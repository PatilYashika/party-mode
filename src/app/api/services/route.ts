import { NextResponse } from "next/server";
import { dbAll } from "@/lib/db";
import { mapService } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const rows = await dbAll("SELECT * FROM services");
  return NextResponse.json({ services: rows.map(mapService) });
}
