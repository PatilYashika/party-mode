import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createNotification, createSession } from "@/lib/auth";
import { dbGet, dbRun } from "@/lib/db";
import { mapUser } from "@/lib/mappers";
import { hashPassword } from "@/lib/password";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { ensureSeeded } from "@/lib/seed";

export async function POST(req: Request) {
  const rl = checkRateLimit(getClientKey(req, "register"), 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  await ensureSeeded();
  try {
    const body = (await req.json()) as Record<string, string>;
    const required = [
      "name",
      "email",
      "phone",
      "college",
      "college_location",
      "department",
      "year_of_study",
      "committee_name",
      "role",
      "password",
    ];

    for (const field of required) {
      if (!body[field]?.trim()) {
        return NextResponse.json(
          { error: `Please fill in ${field.replace(/_/g, " ")}.` },
          { status: 400 }
        );
      }
    }

    const email = body.email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const allowedRoles = ["student_organiser", "committee_member", "event_coordinator"];
    const role = allowedRoles.includes(body.role) ? body.role : "student_organiser";

    const existing = await dbGet("SELECT id FROM users WHERE LOWER(email) = LOWER(?)", [email]);
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in." },
        { status: 409 }
      );
    }

    const id = `user-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    await dbRun(
      `INSERT INTO users (id, name, email, phone, college, college_location, department, year_of_study, committee_name, role, password_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        body.name.trim(),
        email,
        body.phone.trim(),
        body.college.trim(),
        body.college_location.trim(),
        body.department.trim(),
        body.year_of_study.trim(),
        body.committee_name.trim(),
        role,
        hashPassword(body.password),
        now,
      ]
    );

    await createSession(id);
    await createNotification(
      id,
      "Welcome to Swiggy Party Mode!",
      "Create your first college event or try the AI Food Planner to get started.",
      "ai",
      "/create-event"
    );

    const row = await dbGet("SELECT * FROM users WHERE id = ?", [id]);
    return NextResponse.json({ user: mapUser(row!) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Registration failed." }, { status: 500 });
  }
}
