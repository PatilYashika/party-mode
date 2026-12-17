import { NextResponse } from "next/server";
import { createNotification, getCurrentUser } from "@/lib/auth";
import { exchangeSwiggyAuthCode } from "@/lib/swiggy-oauth";

function getRequestOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const origin = getRequestOrigin(req);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDesc = url.searchParams.get("error_description");

  if (error) {
    return NextResponse.redirect(
      `${origin}/vendors?tab=mcp&swiggyError=${encodeURIComponent(errorDesc || error)}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${origin}/vendors?tab=mcp&swiggyError=${encodeURIComponent("Missing OAuth code or state parameter.")}`
    );
  }

  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  try {
    await exchangeSwiggyAuthCode(code, state, user.id);
    createNotification(
      user.id,
      "Swiggy MCP connected (OAuth 2.1)",
      "Your Swiggy account is connected for live read-only restaurant discovery & menu inspection.",
      "success",
      "/vendors?tab=mcp"
    );
    return NextResponse.redirect(`${origin}/vendors?tab=mcp&swiggyAuth=connected`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "OAuth token exchange failed";
    return NextResponse.redirect(
      `${origin}/vendors?tab=mcp&swiggyError=${encodeURIComponent(msg)}`
    );
  }
}
