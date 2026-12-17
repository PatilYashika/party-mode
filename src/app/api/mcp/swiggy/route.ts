import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  discoverSwiggyMCP,
  getSwiggyMCPStatus,
  previewSwiggyMCPCart,
} from "@/lib/swiggy-mcp";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q") || "";
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  const lat = latParam && !Number.isNaN(Number(latParam)) ? Number(latParam) : undefined;
  const lng = lngParam && !Number.isNaN(Number(lngParam)) ? Number(lngParam) : undefined;

  const status = await getSwiggyMCPStatus(user?.id);
  const discovery = await discoverSwiggyMCP({
    userId: user?.id,
    query,
    lat,
    lng,
  });

  return NextResponse.json({ status, ...discovery });
}

export async function POST(req: Request) {
  try {
    const { restaurantId, items } = (await req.json()) as {
      restaurantId?: string;
      items?: { name: string; qty: number; unit_price: number }[];
    };
    if (!restaurantId || !Array.isArray(items)) {
      return NextResponse.json({ error: "restaurantId and items are required." }, { status: 400 });
    }
    const preview = await previewSwiggyMCPCart(restaurantId, items);
    if (!preview) {
      return NextResponse.json({ error: "Mock restaurant not found in MCP adapter." }, { status: 404 });
    }
    return NextResponse.json({ preview });
  } catch {
    return NextResponse.json({ error: "Failed to preview MCP cart." }, { status: 500 });
  }
}
