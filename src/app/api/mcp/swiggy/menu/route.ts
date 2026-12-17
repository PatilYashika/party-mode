import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSwiggyMCPMenu } from "@/lib/swiggy-mcp";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const restaurantId = searchParams.get("restaurantId");
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");
  const pageParam = searchParams.get("page");

  if (!restaurantId) {
    return NextResponse.json({ error: "restaurantId is required." }, { status: 400 });
  }

  try {
    const menu = await getSwiggyMCPMenu({
      userId: user?.id,
      restaurantId,
      lat: latParam && !Number.isNaN(Number(latParam)) ? Number(latParam) : undefined,
      lng: lngParam && !Number.isNaN(Number(lngParam)) ? Number(lngParam) : undefined,
      page: pageParam && !Number.isNaN(Number(pageParam)) ? Number(pageParam) : 1,
    });
    return NextResponse.json({ menu });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch Swiggy MCP menu.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
