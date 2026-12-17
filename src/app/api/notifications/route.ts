import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { dbAll, dbRun } from "@/lib/db";
import { mapNotification } from "@/lib/mappers";
import { ensureSeeded } from "@/lib/seed";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ notifications: [] });

  const rows = await dbAll(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 30",
    [user.id]
  );

  return NextResponse.json({ notifications: rows.map(mapNotification) });
}

export async function PATCH(req: Request) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { id?: string; markAll?: boolean };

  if (body.markAll) {
    await dbRun("UPDATE notifications SET is_read = 1 WHERE user_id = ?", [user.id]);
  } else if (body.id) {
    await dbRun("UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?", [
      body.id,
      user.id,
    ]);
  }

  return NextResponse.json({ ok: true });
}
