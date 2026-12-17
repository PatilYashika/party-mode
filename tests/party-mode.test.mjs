import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { execFileSync, spawn } from "node:child_process";

const ROOT = process.cwd();
const PORT = 3215;
const BASE_URL = `http://127.0.0.1:${PORT}`;

function parseCookieHeader(setCookies) {
  return setCookies.map((c) => c.split(";")[0]).join("; ");
}

test("PostgreSQL migration SQL contains all 17 required tables", () => {
  const sql = fs.readFileSync(
    path.join(ROOT, "db", "migrations", "001_initial_schema.sql"),
    "utf8"
  );
  const expectedTables = [
    "users",
    "sessions",
    "events",
    "vendors",
    "packages",
    "shortlists",
    "quotations",
    "tastings",
    "services",
    "bookings",
    "tracking",
    "reviews",
    "notifications",
    "ai_plans",
    "mcp_oauth_clients",
    "mcp_oauth_states",
    "mcp_oauth_tokens",
  ];
  for (const tbl of expectedTables) {
    assert.match(sql, new RegExp(`CREATE TABLE IF NOT EXISTS ${tbl}\\b`), `Missing table ${tbl}`);
  }
});

test(".env.example contains no real secret values and .gitignore excludes sensitive files", () => {
  const envEx = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
  assert.ok(envEx.includes("DATABASE_URL="));
  assert.ok(envEx.includes("GEMINI_API_KEY="));
  assert.ok(!envEx.includes("AIza"), "Should not contain real Google API key");

  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  for (const entry of ["/node_modules", "/.next/", "/.vercel", ".env.local", "/data/*.db"]) {
    assert.ok(gitignore.includes(entry), `Missing ${entry} in .gitignore`);
  }
});

test("End-to-end API, Auth, Authorization, Workflow & MCP integration suite", async () => {
  const nextBin = path.join(ROOT, "node_modules", "next", "dist", "bin", "next");
  let serverErr = "";
  const server = spawn(process.execPath, [nextBin, "start", "-H", "127.0.0.1", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: ["ignore", "ignore", "pipe"],
    env: {
      ...process.env,
      ENABLE_DEMO_MODE: "true",
      ENABLE_DEMO_ADMIN: "true",
    },
  });
  server.stderr?.on("data", (d) => {
    serverErr += d.toString();
  });

  // Wait for server to listen
  let ready = false;
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(`${BASE_URL}/api/vendors`);
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  assert.ok(ready, `Production server did not start on port ${PORT}: ${serverErr}`);

  try {
    // 1. Unauthenticated guards
    const unauthEvents = await fetch(`${BASE_URL}/api/events`);
    assert.equal(unauthEvents.status, 401);

    const unauthAdmin = await fetch(`${BASE_URL}/api/admin/overview`);
    assert.equal(unauthAdmin.status, 403);

    const unauthCart = await fetch(`${BASE_URL}/api/mcp/swiggy/cart`);
    assert.equal(unauthCart.status, 401);

    // 2. Demo reset & Student session login
    const resetRes = await fetch(`${BASE_URL}/api/demo/reset`, { method: "POST" });
    assert.equal(resetRes.status, 200);
    const studentCookie = parseCookieHeader(resetRes.headers.getSetCookie());
    assert.ok(studentCookie.includes("spm_session="));

    // 3. Student cannot access Admin endpoints
    const studentAdminRes = await fetch(`${BASE_URL}/api/admin/overview`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studentAdminRes.status, 403);

    // 4. Register second user & verify cross-user isolation
    const regEmail = `test-${Date.now()}@nmims.edu.in`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Organiser",
        email: regEmail,
        phone: "+91 98200 11111",
        college: "NMIMS MPSTME",
        college_location: "Vile Parle West, Mumbai",
        department: "Computer Engineering",
        year_of_study: "Third Year (TY)",
        committee_name: "Test Committee",
        role: "student_organiser",
        password: "testpassword123",
      }),
    });
    assert.equal(regRes.status, 201);
    const userBCookie = parseCookieHeader(regRes.headers.getSetCookie());

    // User B must be forbidden from viewing Student A's seeded event
    const crossEvt = await fetch(`${BASE_URL}/api/events/evt-cultural-250`, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(crossEvt.status, 403);

    // 5. Event creation + dietary validation
    const badEvt = await fetch(`${BASE_URL}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        event_name: "Invalid Dietary Test",
        event_date: "2026-12-30",
        attendee_count: 50,
        jain_count: 80,
        total_budget: 6000,
      }),
    });
    assert.equal(badEvt.status, 400);

    const goodEvt = await fetch(`${BASE_URL}/api/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        event_name: "Adappt Smoke Test",
        event_category: "Cultural event",
        event_date: "2026-12-27",
        meal_time: "Lunch",
        attendee_count: 250,
        vegetarian_count: 250,
        jain_count: 30,
        total_budget: 30000,
        budget_per_person: 120,
        cuisines: ["North Indian"],
        meal_types: ["Lunch"],
      }),
    });
    assert.equal(goodEvt.status, 201);
    const createdEvent = (await goodEvt.json()).event;
    assert.equal(createdEvent.attendee_count, 250);

    // 6. AI Food Planner
    const aiRes = await fetch(`${BASE_URL}/api/ai/plan`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        prompt: "Adappt cultural fest for 250 students, Rs 120 per person, veg lunch and 30 Jain",
        eventId: createdEvent.id,
      }),
    });
    assert.equal(aiRes.status, 200);
    const aiData = await aiRes.json();
    assert.equal(aiData.plan.extracted.attendees, 250);
    assert.equal(aiData.plan.extracted.jainCount, 30);

    // 7. Vendor discovery & Swiggy MCP fallback
    const vRes = await fetch(`${BASE_URL}/api/vendors`);
    assert.equal(vRes.status, 200);
    const vData = await vRes.json();
    assert.equal(vData.vendors.length, 10);

    const mcpRes = await fetch(`${BASE_URL}/api/mcp/swiggy?q=`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(mcpRes.status, 200);
    const mcpData = await mcpRes.json();
    assert.equal(mcpData.mode, "swiggy_mcp_mock_adapter");
    assert.equal(mcpData.status.connected, false);

    // 8. Quotation -> Booking -> Tracking -> Review
    const qRes = await fetch(`${BASE_URL}/api/quotations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        event_id: createdEvent.id,
        vendor_id: "vendor-annapurna",
        quantity: 250,
        vegetarian_count: 250,
        jain_count: 30,
        budget_per_person: 120,
        simulate_instant_quote: true,
      }),
    });
    assert.equal(qRes.status, 201);
    const quote = (await qRes.json()).quotation;
    assert.equal(quote.status, "received");

    const bRes = await fetch(`${BASE_URL}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ quotation_id: quote.id, payment_method: "upi" }),
    });
    assert.equal(bRes.status, 201);
    const booking = (await bRes.json()).booking;
    assert.ok(booking.booking_reference.startsWith("SPM-2026-"));

    // Cross-user must not read Student A's booking
    const crossBooking = await fetch(`${BASE_URL}/api/bookings/${booking.id}`, {
      headers: { Cookie: userBCookie },
    });
    assert.equal(crossBooking.status, 403);

    const trkRes = await fetch(`${BASE_URL}/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({ stage: "order_delivered" }),
    });
    assert.equal(trkRes.status, 200);
    assert.equal((await trkRes.json()).booking.booking_status, "order_delivered");

    const revRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: studentCookie },
      body: JSON.stringify({
        booking_id: booking.id,
        food_quality: 5,
        taste: 5,
        quantity: 5,
        timeliness: 5,
        pricing_transparency: 5,
        vendor_coordination: 5,
        tags: ["On-time delivery"],
        feedback: "Automated test review",
      }),
    });
    assert.equal(revRes.status, 201);

    // 9. Admin authorization check (Demo Admin)
    const adminLogin = await fetch(`${BASE_URL}/api/auth/demo`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "admin" }),
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = parseCookieHeader(adminLogin.headers.getSetCookie());

    const adminOverview = await fetch(`${BASE_URL}/api/admin/overview`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminOverview.status, 200);

    // 10. Restore clean seeded demo baseline
    const finalReset = await fetch(`${BASE_URL}/api/demo/reset`, { method: "POST" });
    assert.equal(finalReset.status, 200);
  } finally {
    server.stderr?.destroy();
    if (process.platform === "win32" && server.pid) {
      try {
        execFileSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], { stdio: "ignore" });
      } catch {
        // ignore if already exited
      }
    } else {
      server.kill("SIGKILL");
    }
    server.unref();
  }
});
