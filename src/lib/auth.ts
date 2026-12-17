import crypto from "node:crypto";
import { cookies } from "next/headers";
import { dbGet, dbRun } from "./db";
import { mapUser } from "./mappers";
import { ensureSeeded } from "./seed";
import type { User } from "./types";

const SESSION_COOKIE = "spm_session";

export function isDemoModeEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.ENABLE_DEMO_MODE === "true";
  }
  return process.env.ENABLE_DEMO_MODE !== "false";
}

export function isDemoAdminEnabled(): boolean {
  if (process.env.NODE_ENV === "production") {
    return process.env.ENABLE_DEMO_ADMIN === "true";
  }
  return process.env.ENABLE_DEMO_ADMIN !== "false";
}

export async function getCurrentUser(): Promise<User | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await dbGet(
    `SELECT u.* FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token = ?`,
    [token]
  );

  if (!row) return null;
  return mapUser(row);
}

export async function createSession(userId: string): Promise<string> {
  await ensureSeeded();
  const token = crypto.randomBytes(32).toString("hex");
  await dbRun("INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)", [
    token,
    userId,
    new Date().toISOString(),
  ]);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL === "1" || process.env.FORCE_SECURE_COOKIES === "true",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });

  return token;
}

export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await dbRun("DELETE FROM sessions WHERE token = ?", [token]);
  }
  cookieStore.delete(SESSION_COOKIE);
}

export async function createNotification(
  userId: string,
  title: string,
  message: string,
  type: "info" | "success" | "warning" | "ai" = "info",
  link = "/dashboard"
) {
  await dbRun(
    `INSERT INTO notifications (id, user_id, title, message, type, link, is_read, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    [
      `notif-${crypto.randomUUID().slice(0, 8)}`,
      userId,
      title,
      message,
      type,
      link,
      new Date().toISOString(),
    ]
  );
}
