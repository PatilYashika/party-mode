import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getLiveSwiggyFoodCart } from "@/lib/swiggy-mcp";
import { getSwiggyOAuthConnectionInfo } from "@/lib/swiggy-oauth";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const oauth = await getSwiggyOAuthConnectionInfo(user.id);
  if (!oauth.connected) {
    return NextResponse.json(
      { error: "Connect Swiggy OAuth 2.1 first to inspect your live cart." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const addressId = searchParams.get("addressId") || undefined;

  try {
    const cart = await getLiveSwiggyFoodCart(user.id, addressId);
    return NextResponse.json({ cart });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to read Swiggy food cart.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
