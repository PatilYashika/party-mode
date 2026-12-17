# Swiggy Party Mode

**Tagline:** *One Event. One Platform. Every Food Arrangement Sorted.*

Swiggy Party Mode is an AI-powered bulk food discovery, college event planning, custom quotation, and catering booking prototype designed for college committees and student event organisers managing events for **20–500 attendees**.

> **Prototype Transparency Notice:** Fictional catering partners (`(Demo)`), simulated vendor quotations, simulated checkout payments, and 7-stage bulk fulfilment tracking are clearly labelled as prototype simulations. Live Swiggy restaurant discovery and menus are wired through the official **Swiggy Food MCP** (`https://mcp.swiggy.com/food`) via OAuth 2.1 with PKCE, with a clearly labelled mock fallback when not connected.

---

## 1. Problem Statement

Student committees organising college festivals, hackathons, workshops, and cultural events currently coordinate bulk food across fragmented phone calls, WhatsApp spreadsheets, and guesswork around quantities, budgets, Jain/vegetarian dietary splits, buffet hardware, and delivery timing. Standard consumer food delivery apps do not handle 100–500 plate capacity, custom quotations, tasting sessions, or serving staff.

## 2. Proposed Solution

Swiggy Party Mode combines:
- A structured **7-step event requirement brief** with automatic per-person/total budget calculation and dietary validation.
- An **AI Event Food Planner** that converts natural-language requirements into portioned menus, Jain separation plans, and explained vendor matches.
- A **Verified Event-Ready Partners marketplace** strictly separated from standard Swiggy restaurant discovery listings.
- **Side-by-side vendor comparison**, **custom itemised quotations**, **optional food tasting requests**, **additional event services**, **simulated bulk checkout**, **7-stage order tracking**, **post-event reviews**, and a **role-gated Admin Console**.

---

## 3. Key Features

- **Organiser Authentication & Demo Mode**: Email/password registration and login with salted `scrypt` password hashing, HTTP-only session cookies, and configurable Demo Access.
- **Dynamic Dashboard**: Calculated event counts, upcoming event cards, activity feed, and recommended Event-Ready Partners.
- **7-Step Create Event Wizard**: Event details, Mumbai campus presets + browser GPS geolocation, attendee/dietary validation, live budget calculator, cuisine/meal preferences, additional services, and review/draft saving.
- **AI Event Food Planner**: Optional Google Gemini API (`GEMINI_API_KEY`) on the server with a deterministic demo AI fallback engine.
- **Discover Vendors + Location Preferences**: Filters (price/plate, cuisine, veg, Jain, buffet, staff, rating, capacity, distance), sorting (including *Nearest to selected location* via Haversine distance), browser GPS detection, and 4 tabs (*All*, *Verified Event-Ready Partners*, *Swiggy Discovery*, *Swiggy MCP*).
- **Swiggy Food MCP Integration**: Official `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) + OAuth 2.1 PKCE (`S256`) + RFC 7591 Dynamic Client Registration (`tools/list`, `get_addresses`, `search_restaurants`, `get_restaurant_menu`, read-only `get_food_cart`) with a mock fallback adapter.
- **Vendor Comparison & Shortlist**: Compare 2–4 vendors side-by-side with AI summary and data-backed highlights.
- **Quotations, Tastings & Additional Services**: Itemised quotes, simulated vendor responses, tasting schedules, and 8 add-on event services (serving staff, buffet setup, live counters, eco plates, cutlery, equipment, presentation, tables).
- **Bulk Booking, Tracking & Reviews**: Printable booking confirmations (`SPM-2026-XXXX`), 7-stage simulated fulfilment timeline, and 6-category post-delivery reviews.
- **Competition Demo Mode (`/demo-mode`)**: Pre-loaded with **Adappt** (250 attendees, ₹30,000, Veg + 30 Jain), **Indian Automation Games** (150 attendees), and **BuildAndGrow AI Hackathon** (60 attendees) at **NMIMS's Mukesh Patel School of Technology Management and Engineering (Vile Parle West, Mumbai)**, plus one-click reset.

---

## 4. Technology Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Next.js Route Handlers (Node.js runtime)
- **Database**:
  - **Production (Vercel)**: **Neon PostgreSQL** via `pg` connection pool (`DATABASE_URL`)
  - **Local Dev Fallback**: SQLite via Node.js built-in `node:sqlite` (`data/party-mode.db`) when `DATABASE_URL` is unset
- **MCP & AI**: `@modelcontextprotocol/sdk` (Streamable HTTP + OAuth 2.1 PKCE), optional Google Gemini API (`GEMINI_API_KEY`)

---

## 5. Project Folder Structure

```text
├── db/
│   ├── migrations/001_initial_schema.sql   # PostgreSQL (Neon) DDL for all 17 tables
│   ├── migrate.mjs                         # Migration runner (npm run db:migrate)
│   └── seed.mjs                            # Schema check / seed helper (npm run db:seed)
├── public/images/                          # Local hero & vendor food photography
├── src/
│   ├── app/
│   │   ├── api/                            # Auth, Events, AI, Vendors, Quotations, Bookings, Reviews, MCP, Admin
│   │   ├── admin/page.tsx                  # Admin Console
│   │   ├── ai-planner/page.tsx             # AI Event Food Planner
│   │   ├── bookings/page.tsx               # Bookings, 7-stage Tracking & Reviews
│   │   ├── compare/page.tsx                # Side-by-Side Vendor Comparison
│   │   ├── create-event/page.tsx           # 7-Step Event Requirement Wizard
│   │   ├── dashboard/page.tsx              # Organiser Dashboard
│   │   ├── demo-mode/page.tsx              # Competition Evaluator Walkthrough
│   │   ├── events/page.tsx                 # My Events
│   │   ├── help/page.tsx                   # Help & Prototype Transparency
│   │   ├── login/page.tsx                  # Sign In & Demo Access
│   │   ├── quotations/page.tsx             # Quotations, Tastings & Bulk Checkout
│   │   ├── register/page.tsx               # Organiser Registration
│   │   ├── services/page.tsx               # Additional Event Services
│   │   ├── shortlist/page.tsx              # Shortlisted Vendors
│   │   └── vendors/                        # Marketplace + Swiggy MCP + Vendor Profiles
│   ├── components/                         # AppProvider, AppShell, ConfirmDialog, QuotationModal
│   └── lib/                                # db.ts, seed.ts, auth.ts, password.ts, ai-planner.ts, swiggy-mcp.ts, swiggy-oauth.ts, locations.ts
├── tests/party-mode.test.mjs               # Automated API, auth & DB integration tests
├── .env.example                            # Environment variable template (no secrets)
├── eslint.config.mjs                       # ESLint 9 Next.js config
└── package.json
```

---

## 6. Local Installation & Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create environment file (optional for local SQLite; required for Neon PostgreSQL):**
   ```bash
   cp .env.example .env.local
   ```
   - Leave `DATABASE_URL` empty to run locally on SQLite (`data/party-mode.db`), which auto-initializes and seeds on the first request.
3. **Start the development server:**
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.

---

## 7. Environment Variables

| Variable | Required? | Where to Set | Purpose |
|---|---|---|---|
| `DATABASE_URL` | **Yes on Vercel** (Optional locally) | `.env.local` & Vercel Env Vars | Neon PostgreSQL pooled connection string (`postgresql://...sslmode=require`). |
| `GEMINI_API_KEY` | Optional | `.env.local` & Vercel Env Vars | Server-side Gemini API key for AI Food Planner summaries; falls back to deterministic demo AI if omitted. |
| `ENABLE_DEMO_MODE` | Recommended `true` for prototype demos | `.env.local` & Vercel Env Vars | Controls `/api/auth/demo` and `/api/demo/reset` in production (`NODE_ENV=production`). |
| `ENABLE_DEMO_ADMIN` | Keep `false` on public prod | Vercel Env Vars | Gates one-click Demo Admin quick-switch in production. |
| `DEMO_USER_PASSWORD` | Optional | Vercel Env Vars | Custom password for seeded demo student account in production. |
| `DEMO_ADMIN_PASSWORD` | Optional | Vercel Env Vars | Custom password for seeded admin account in production. |
| `DEMO_RESET_SECRET` | Optional (recommended on prod) | Vercel Env Vars | Secret header `x-demo-reset-secret` required for unauthenticated `POST /api/demo/reset` in production. |

---

## 8. Database Setup & Migrations (Neon PostgreSQL)

### What is Neon PostgreSQL?
Neon is a serverless PostgreSQL database designed for Vercel deployments (since Vercel serverless functions do not have persistent local disk storage for SQLite).

### Step-by-Step Neon Setup
1. Sign up free at [https://neon.tech](https://neon.tech) and click **Create Project** (e.g., `swiggy-party-mode`, region `ap-south-1` / Mumbai or Singapore).
2. On the Neon Dashboard, click **Connect** and select **Connection string** (enable **Pooled connection** — the hostname contains `-pooler`).
3. Copy the connection string into `.env.local` (locally) and Vercel **Project Settings → Environment Variables** as `DATABASE_URL`:
   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-south-1.aws.neon.tech/neondb?sslmode=require
   ```
4. **Run the PostgreSQL migration:**
   ```bash
   npm run db:migrate
   ```
   This applies [db/migrations/001_initial_schema.sql](db/migrations/001_initial_schema.sql) and records it in `schema_migrations`.
5. **Seed demo data (optional):**
   ```bash
   npm run db:seed
   ```
   The application also automatically seeds missing demo vendors/events on the first API request (`ensureSeeded()`).

---

## 9. Build, Lint & Testing Commands

```bash
npx tsc --noEmit   # TypeScript type-checking
npm run lint       # ESLint check
npm run build      # Next.js production build
npm test           # Automated end-to-end API, auth, ownership & MCP tests
npm run start      # Run production server locally
```

---

## 10. API Route Overview

- **Auth & Demo**: `POST /api/auth/login`, `POST /api/auth/register`, `POST /api/auth/demo`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/demo/reset`
- **Dashboard & Events**: `GET /api/dashboard`, `GET/POST /api/events`, `GET/PATCH/DELETE /api/events/[id]`
- **AI Planner**: `GET/POST /api/ai/plan`
- **Vendors, Shortlists & Services**: `GET/POST /api/vendors`, `GET/PATCH /api/vendors/[id]`, `GET/POST/DELETE /api/shortlists`, `GET /api/services`
- **Quotations & Tastings**: `GET/POST /api/quotations`, `PATCH /api/quotations/[id]`, `GET/POST/PATCH /api/tastings`
- **Bookings, Tracking & Reviews**: `GET/POST /api/bookings`, `GET/PATCH /api/bookings/[id]`, `GET/POST /api/reviews`
- **Notifications & Admin**: `GET/PATCH /api/notifications`, `GET /api/admin/overview`
- **Swiggy Food MCP**: `GET/POST /api/mcp/swiggy`, `GET /api/mcp/swiggy/menu`, `GET /api/mcp/swiggy/cart`, `GET /api/mcp/swiggy/oauth/start`, `GET /api/mcp/swiggy/oauth/callback`, `POST /api/mcp/swiggy/oauth/disconnect`

---

## 11. Authentication & Security Overview

- Passwords are salted and hashed with Node.js `crypto.scryptSync` and verified via `crypto.timingSafeEqual`.
- Sessions are stored in the `sessions` database table and delivered via `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production).
- Every user-owned resource (`events`, `quotations`, `tastings`, `bookings`, `reviews`, `shortlists`, `ai_plans`) enforces strict ownership checks (`user_id === session.user.id || role === "admin"`).
- Rate limiting protects login, registration, demo access, demo reset, and AI planner endpoints.

---

## 12. Swiggy MCP Integration Status & Limitations

- Uses `@modelcontextprotocol/sdk` (`StreamableHTTPClientTransport`) targeting `https://mcp.swiggy.com/food` with **OAuth 2.1 + PKCE (`S256`)** and RFC 7591 Dynamic Client Registration.
- Tokens are stored strictly server-side in `mcp_oauth_tokens`.
- **On `http://localhost:3000`**: Self-serve OAuth works without prior approval; click **Connect Swiggy Account (OAuth 2.1 PKCE)** on `/vendors?tab=mcp` and complete Phone + OTP.
- **On Vercel (non-localhost domains)**: Production redirect URIs must be allowlisted via Swiggy Builders Club (`https://mcp.swiggy.com/builders/docs/operate/access.md`). Until connected, the UI clearly runs on the `swiggy_mcp_mock_adapter` fallback.
- **Safety Scope**: Only read-only tools (`tools/list`, `get_addresses`, `search_restaurants`, `get_restaurant_menu`, `get_food_cart`) are exposed. Mutating cart and order placement tools are disabled.

---

## 13. Deploying to Vercel

1. Push this repository to GitHub (see commands provided in deployment instructions).
2. In **Vercel**, click **Add New → Project** and import your GitHub repository.
3. Add **Environment Variables** in Vercel (`DATABASE_URL` from Neon, plus `ENABLE_DEMO_MODE=true` if deploying as a public competition demo; keep `ENABLE_DEMO_ADMIN=false` unless needed).
4. Click **Deploy**.
5. Run `npm run db:migrate` once against your Neon `DATABASE_URL` (or let the app auto-initialize schema + seed on first request).
