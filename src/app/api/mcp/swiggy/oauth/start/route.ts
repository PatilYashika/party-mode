import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createSwiggyAuthUrl } from "@/lib/swiggy-oauth";

function getRequestOrigin(req: Request): string {
  const url = new URL(req.url);
  const proto = req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const origin = getRequestOrigin(req);

  if (!user) {
    return NextResponse.redirect(`${origin}/login`);
  }

  try {
    const authUrl = await createSwiggyAuthUrl(user.id, origin);
    return NextResponse.redirect(authUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not initiate Swiggy OAuth";
    return NextResponse.redirect(
      `${origin}/vendors?tab=mcp&swiggyError=${encodeURIComponent(msg)}`
    );
  }
}
