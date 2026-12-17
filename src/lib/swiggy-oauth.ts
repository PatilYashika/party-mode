import crypto from "node:crypto";
import { dbGet, dbRun } from "./db";

export const SWIGGY_MCP_BASE = "https://mcp.swiggy.com";
export const SWIGGY_FOOD_MCP_URL = "https://mcp.swiggy.com/food";

export interface SwiggyAuthServerMetadata {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint?: string;
  scopes_supported?: string[];
  code_challenge_methods_supported?: string[];
}

interface StoredClientRow {
  redirect_uri: string;
  issuer: string;
  client_id: string;
  client_secret: string | null;
}

interface StoredTokenRow {
  user_id: string;
  issuer: string;
  access_token: string;
  refresh_token: string | null;
  token_type: string;
  scope: string;
  expires_at: number;
  updated_at: string;
}

let cachedMetadata: { data: SwiggyAuthServerMetadata; fetchedAt: number } | null = null;

/**
 * Discover OAuth 2.1 metadata dynamically via RFC 9728 + RFC 8414 from mcp.swiggy.com.
 */
export async function getSwiggyOAuthMetadata(): Promise<SwiggyAuthServerMetadata> {
  if (cachedMetadata && Date.now() - cachedMetadata.fetchedAt < 1000 * 60 * 30) {
    return cachedMetadata.data;
  }

  let authBase = SWIGGY_MCP_BASE;
  try {
    const resMeta = await fetch(`${SWIGGY_MCP_BASE}/.well-known/oauth-protected-resource`, {
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (resMeta.ok) {
      const pr = (await resMeta.json()) as { authorization_servers?: string[] };
      if (pr.authorization_servers?.[0]) {
        const parsed = new URL(pr.authorization_servers[0]);
        authBase = parsed.origin;
      }
    }
  } catch {
    // Use default origin
  }

  const asResp = await fetch(`${authBase}/.well-known/oauth-authorization-server`, {
    signal: AbortSignal.timeout(6000),
    cache: "no-store",
  });
  if (!asResp.ok) {
    throw new Error(`Swiggy OAuth discovery failed (${asResp.status})`);
  }

  const metadata = (await asResp.json()) as SwiggyAuthServerMetadata;
  if (!metadata.authorization_endpoint || !metadata.token_endpoint) {
    throw new Error("Incomplete OAuth metadata returned by Swiggy MCP server.");
  }

  cachedMetadata = { data: metadata, fetchedAt: Date.now() };
  return metadata;
}

/**
 * RFC 7591 Dynamic Client Registration for the local/configured OAuth callback URI.
 */
async function ensureRegisteredClient(
  redirectUri: string,
  metadata: SwiggyAuthServerMetadata
): Promise<StoredClientRow> {
  const existing = (await dbGet(
    "SELECT * FROM mcp_oauth_clients WHERE redirect_uri = ? AND issuer = ?",
    [redirectUri, metadata.issuer]
  )) as StoredClientRow | undefined;
  if (existing) return existing;

  if (!metadata.registration_endpoint) {
    throw new Error("Swiggy OAuth metadata does not provide a registration_endpoint.");
  }

  const regResp = await fetch(metadata.registration_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "Swiggy Party Mode (Prototype)",
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      scope: "mcp:tools mcp:resources",
    }),
    signal: AbortSignal.timeout(8000),
  });

  if (!regResp.ok) {
    const errText = await regResp.text().catch(() => "");
    throw new Error(
      `Dynamic Client Registration failed (${regResp.status}): ${errText.slice(0, 200)}`
    );
  }

  const regData = (await regResp.json()) as {
    client_id?: string;
    client_secret?: string;
  };
  if (!regData.client_id) {
    throw new Error("Dynamic Client Registration did not return a client_id.");
  }

  await dbRun(
    `INSERT INTO mcp_oauth_clients (redirect_uri, issuer, client_id, client_secret, registration_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (redirect_uri) DO UPDATE SET
       issuer = EXCLUDED.issuer,
       client_id = EXCLUDED.client_id,
       client_secret = EXCLUDED.client_secret,
       registration_json = EXCLUDED.registration_json,
       created_at = EXCLUDED.created_at`,
    [
      redirectUri,
      metadata.issuer,
      regData.client_id,
      regData.client_secret || null,
      JSON.stringify(regData),
      new Date().toISOString(),
    ]
  );

  return {
    redirect_uri: redirectUri,
    issuer: metadata.issuer,
    client_id: regData.client_id,
    client_secret: regData.client_secret || null,
  };
}

/**
 * Initiates OAuth 2.1 + PKCE (S256) flow and returns the Swiggy authorization URL.
 */
export async function createSwiggyAuthUrl(userId: string, origin: string): Promise<string> {
  const metadata = await getSwiggyOAuthMetadata();
  const redirectUri = `${origin.replace(/\/$/, "")}/api/mcp/swiggy/oauth/callback`;
  const client = await ensureRegisteredClient(redirectUri, metadata);

  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  const state = crypto.randomBytes(24).toString("base64url");

  // Clean up expired states older than 15 minutes
  const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  await dbRun("DELETE FROM mcp_oauth_states WHERE created_at < ?", [cutoff]);

  await dbRun(
    `INSERT INTO mcp_oauth_states (state, user_id, code_verifier, redirect_uri, client_id, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [state, userId, codeVerifier, redirectUri, client.client_id, new Date().toISOString()]
  );

  const url = new URL(metadata.authorization_endpoint);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", client.client_id);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", state);
  url.searchParams.set("scope", "mcp:tools mcp:resources");
  url.searchParams.set("resource", SWIGGY_MCP_BASE);

  return url.toString();
}

/**
 * Completes OAuth 2.1 PKCE callback by exchanging authorization code + verifier for tokens.
 */
export async function exchangeSwiggyAuthCode(
  code: string,
  state: string,
  currentUserId: string
): Promise<{ scope: string; expiresAt: number }> {
  const row = (await dbGet("SELECT * FROM mcp_oauth_states WHERE state = ?", [state])) as
    | {
        state: string;
        user_id: string;
        code_verifier: string;
        redirect_uri: string;
        client_id: string;
        created_at: string | Date;
      }
    | undefined;

  if (!row) {
    throw new Error("Invalid or expired OAuth state parameter.");
  }

  // Delete state immediately so it cannot be replayed
  await dbRun("DELETE FROM mcp_oauth_states WHERE state = ?", [state]);

  if (row.user_id !== currentUserId) {
    throw new Error("OAuth session mismatch for current Party Mode user.");
  }

  const createdMs =
    row.created_at instanceof Date ? row.created_at.getTime() : new Date(row.created_at).getTime();
  const ageMs = Date.now() - createdMs;
  if (ageMs > 15 * 60 * 1000) {
    throw new Error("OAuth authorization session expired. Please try connecting again.");
  }

  const metadata = await getSwiggyOAuthMetadata();
  const clientRow = (await dbGet(
    "SELECT * FROM mcp_oauth_clients WHERE redirect_uri = ? AND issuer = ?",
    [row.redirect_uri, metadata.issuer]
  )) as StoredClientRow | undefined;

  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    code_verifier: row.code_verifier,
    redirect_uri: row.redirect_uri,
    client_id: row.client_id,
  });
  if (clientRow?.client_secret) {
    body.set("client_secret", clientRow.client_secret);
  }

  const tokenResp = await fetch(metadata.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    signal: AbortSignal.timeout(10000),
  });

  if (!tokenResp.ok) {
    const errBody = await tokenResp.text().catch(() => "");
    throw new Error(`Token exchange failed (${tokenResp.status}): ${errBody.slice(0, 200)}`);
  }

  const tokenData = (await tokenResp.json()) as {
    access_token?: string;
    refresh_token?: string;
    token_type?: string;
    expires_in?: number;
    scope?: string;
  };

  if (!tokenData.access_token) {
    throw new Error("Token endpoint did not return an access_token.");
  }

  const expiresInSec = Number(tokenData.expires_in || 432000);
  const expiresAt = Date.now() + expiresInSec * 1000;
  const scope = tokenData.scope || "mcp:tools mcp:resources";

  await dbRun(
    `INSERT INTO mcp_oauth_tokens (user_id, issuer, access_token, refresh_token, token_type, scope, expires_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET
       issuer = EXCLUDED.issuer,
       access_token = EXCLUDED.access_token,
       refresh_token = EXCLUDED.refresh_token,
       token_type = EXCLUDED.token_type,
       scope = EXCLUDED.scope,
       expires_at = EXCLUDED.expires_at,
       updated_at = EXCLUDED.updated_at`,
    [
      currentUserId,
      metadata.issuer,
      tokenData.access_token,
      tokenData.refresh_token || null,
      tokenData.token_type || "Bearer",
      scope,
      expiresAt,
      new Date().toISOString(),
    ]
  );

  return { scope, expiresAt };
}

export async function getSwiggyOAuthConnectionInfo(userId: string | null | undefined) {
  if (!userId) {
    return {
      connected: false,
      scope: null,
      expiresAt: null,
      hasRefreshToken: false,
    };
  }
  const row = (await dbGet(
    "SELECT issuer, scope, expires_at, refresh_token, updated_at FROM mcp_oauth_tokens WHERE user_id = ?",
    [userId]
  )) as
    | {
        issuer: string;
        scope: string;
        expires_at: number | string;
        refresh_token: string | null;
        updated_at: string;
      }
    | undefined;

  if (!row) {
    return {
      connected: false,
      scope: null,
      expiresAt: null,
      hasRefreshToken: false,
    };
  }

  return {
    connected: true,
    scope: row.scope,
    expiresAt: new Date(Number(row.expires_at)).toISOString(),
    hasRefreshToken: Boolean(row.refresh_token),
  };
}

/**
 * Refreshes an expired or near-expiry Swiggy OAuth token using grant_type=refresh_token.
 * Never exposes tokens outside server memory/DB.
 */
export async function refreshSwiggyAccessToken(userId: string): Promise<string | null> {
  const row = (await dbGet("SELECT * FROM mcp_oauth_tokens WHERE user_id = ?", [userId])) as
    | StoredTokenRow
    | undefined;

  if (!row || !row.refresh_token) {
    if (row) await dbRun("DELETE FROM mcp_oauth_tokens WHERE user_id = ?", [userId]);
    return null;
  }

  try {
    const metadata = await getSwiggyOAuthMetadata();
    const clientRow = (await dbGet(
      "SELECT * FROM mcp_oauth_clients WHERE issuer = ? LIMIT 1",
      [metadata.issuer]
    )) as StoredClientRow | undefined;

    const params = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: row.refresh_token,
    });
    if (clientRow?.client_id) params.set("client_id", clientRow.client_id);
    if (clientRow?.client_secret) params.set("client_secret", clientRow.client_secret);

    const resp = await fetch(metadata.token_endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(10000),
    });

    if (!resp.ok) {
      await dbRun("DELETE FROM mcp_oauth_tokens WHERE user_id = ?", [userId]);
      return null;
    }

    const tokenData = (await resp.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    if (!tokenData.access_token) {
      await dbRun("DELETE FROM mcp_oauth_tokens WHERE user_id = ?", [userId]);
      return null;
    }

    const expiresAt = Date.now() + Number(tokenData.expires_in || 432000) * 1000;
    await dbRun(
      `UPDATE mcp_oauth_tokens
       SET access_token = ?, refresh_token = ?, scope = ?, expires_at = ?, updated_at = ?
       WHERE user_id = ?`,
      [
        tokenData.access_token,
        tokenData.refresh_token || row.refresh_token,
        tokenData.scope || row.scope,
        expiresAt,
        new Date().toISOString(),
        userId,
      ]
    );

    return tokenData.access_token;
  } catch {
    return null;
  }
}

/**
 * Returns a valid access token for the user, refreshing automatically if expiring within 60s.
 */
export async function getValidSwiggyAccessToken(userId: string): Promise<string | null> {
  const row = (await dbGet("SELECT * FROM mcp_oauth_tokens WHERE user_id = ?", [userId])) as
    | StoredTokenRow
    | undefined;

  if (!row) return null;

  // Refresh proactively if less than 60 seconds remain
  if (Date.now() >= Number(row.expires_at) - 60_000) {
    return refreshSwiggyAccessToken(userId);
  }
  return row.access_token;
}

export async function disconnectSwiggyOAuth(userId: string): Promise<void> {
  const row = (await dbGet("SELECT access_token FROM mcp_oauth_tokens WHERE user_id = ?", [
    userId,
  ])) as { access_token: string } | undefined;

  if (row?.access_token) {
    try {
      await fetch(`${SWIGGY_MCP_BASE}/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${row.access_token}` },
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      // Best-effort remote revocation
    }
  }

  await dbRun("DELETE FROM mcp_oauth_tokens WHERE user_id = ?", [userId]);
}
