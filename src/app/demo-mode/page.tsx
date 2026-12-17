"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  RotateCcw,
  Sparkles,
  Trophy,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR } from "@/lib/format";
import type { Booking, PartyEvent, Quotation, Review } from "@/lib/types";

export default function DemoModePage() {
  const { user, compareIds, resetDemoMode } = useApp();
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [resetting, setResetting] = useState(false);

  const loadState = React.useCallback(async () => {
    const [eRes, qRes, bRes, rRes] = await Promise.all([
      fetch("/api/events", { cache: "no-store" }),
      fetch("/api/quotations", { cache: "no-store" }),
      fetch("/api/bookings", { cache: "no-store" }),
      fetch("/api/reviews", { cache: "no-store" }),
    ]);
    if (eRes.ok) setEvents(((await eRes.json()) as { events: PartyEvent[] }).events || []);
    if (qRes.ok) setQuotations(((await qRes.json()) as { quotations: Quotation[] }).quotations || []);
    if (bRes.ok) setBookings(((await bRes.json()) as { bookings: Booking[] }).bookings || []);
    if (rRes.ok) setReviews(((await rRes.json()) as { reviews: Review[] }).reviews || []);
  }, []);

  useEffect(() => {
    if (user) {
      void Promise.resolve().then(() => loadState());
    }
  }, [user, loadState]);

  async function handleReset() {
    setResetting(true);
    try {
      await resetDemoMode();
      await loadState();
    } finally {
      setResetting(false);
    }
  }

  const culturalEvent =
    events.find((e) => e.attendee_count === 250 && e.total_budget === 30000) || events[0];
  const culturalQuote = quotations.find((q) => q.quantity === 250) || quotations[0];
  const culturalBooking = bookings.find((b) => b.attendee_count === 250);
  const culturalDelivered = culturalBooking?.booking_status === "order_delivered";
  const culturalReviewed = culturalBooking
    ? reviews.some((r) => r.booking_id === culturalBooking.id)
    : false;

  const steps = [
    {
      num: 1,
      title: "Create or Inspect Adappt (NMIMS MPSTME Mumbai)",
      detail: "250 attendees · ₹30,000 budget (₹120/person) · Vegetarian Lunch + 30 Jain meals · Vile Parle West",
      done: Boolean(culturalEvent),
      href: culturalEvent ? `/events?eventId=${culturalEvent.id}` : "/create-event",
      cta: culturalEvent ? "View Event" : "Create Event",
    },
    {
      num: 2,
      title: "Generate an AI Food Plan",
      detail: "Parse natural-language event brief, estimate quantities, and explain vendor matches",
      done: false,
      href: culturalEvent ? `/ai-planner?eventId=${culturalEvent.id}` : "/ai-planner",
      cta: "Open AI Planner",
    },
    {
      num: 3,
      title: "Discover Restaurants & Event-Ready Partners",
      detail: "Filter by ₹120/plate, Vegetarian, Jain, and 250+ capacity (+ Swiggy MCP discovery)",
      done: true,
      href: culturalEvent ? `/vendors?eventId=${culturalEvent.id}` : "/vendors",
      cta: "Discover Vendors",
    },
    {
      num: 4,
      title: "Compare Three Vendors Side by Side",
      detail: "Compare price per plate, capacity, Jain confirmation & buffet services",
      done: compareIds.length >= 3,
      href: "/compare",
      cta: `Compare (${compareIds.length} selected)`,
    },
    {
      num: 5,
      title: "View a Vendor Profile",
      detail: "Inspect Annapurna Campus Kitchens (Demo) packages, capacity & reviews",
      done: true,
      href: "/vendors/vendor-annapurna",
      cta: "View Vendor Profile",
    },
    {
      num: 6,
      title: "Request & Receive a Simulated Quotation",
      detail: "Review itemised 250-plate menu, Jain separation & simulated quote response",
      done: Boolean(culturalQuote && culturalQuote.status !== "sent"),
      href: "/quotations",
      cta: "Review Quotations",
    },
    {
      num: 7,
      title: "Select Optional Serving Services",
      detail: "Attach Buffet Setup, Serving Staff, or Eco Plates to the event quotation",
      done: Boolean(culturalQuote && culturalQuote.selected_services.length > 0),
      href: "/services",
      cta: "Additional Services",
    },
    {
      num: 8,
      title: "Confirm Bulk Booking & Simulated Payment",
      detail: "Complete simulated UPI/card/terms checkout and get booking reference SPM-2026-XXXX",
      done: Boolean(culturalBooking),
      href: "/quotations",
      cta: culturalBooking ? `Booked (${culturalBooking.booking_reference})` : "Proceed to Booking",
    },
    {
      num: 9,
      title: "Track Order Through Fulfilment Stages",
      detail: "Advance simulated status from Confirmed → Dispatched → Order Delivered",
      done: Boolean(culturalDelivered),
      href: culturalBooking ? `/bookings?ref=${culturalBooking.booking_reference}` : "/bookings",
      cta: "Track Order",
    },
    {
      num: 10,
      title: "Submit Post-Event Feedback",
      detail: "Rate quality, taste, timeliness & Jain coordination once marked Delivered",
      done: Boolean(culturalReviewed),
      href: culturalBooking ? `/bookings?ref=${culturalBooking.booking_reference}` : "/bookings",
      cta: "Submit Feedback",
    },
  ];

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF4EC] text-[#FC8019] text-xs font-semibold">
              <Trophy className="w-4 h-4" />
              Competition Evaluator Walkthrough
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#202124]">
              Adappt Demo Scenario · NMIMS MPSTME Mumbai
            </h1>
            <p className="text-sm text-gray-600">
              Consistent end-to-end demonstration across <strong>Adappt</strong> (250 pax ·{" "}
              {formatINR(30000)}), <strong>Indian Automation Games</strong>, and{" "}
              <strong>BuildAndGrow AI Hackathon</strong> at NMIMS&apos;s Mukesh Patel School of
              Technology Management and Engineering.
            </p>
          </div>
          <button
            type="button"
            disabled={resetting}
            onClick={handleReset}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#202124] hover:bg-black disabled:opacity-50 text-white text-xs font-semibold shadow-xs"
          >
            <RotateCcw className="w-4 h-4 text-[#FC8019]" />
            {resetting ? "Resetting..." : "Reset Competition Demo"}
          </button>
        </div>

        <div className="bg-[#FFF4EC] border border-orange-200 rounded-2xl p-4 text-xs text-[#202124] flex items-start gap-2.5">
          <Sparkles className="w-4 h-4 text-[#FC8019] shrink-0 mt-0.5" />
          <p>
            <strong>Evaluator Note:</strong> All fictional caterers, quotations, payment methods, and
            bulk order tracking transitions are simulated for competition demonstration. Live Swiggy
            capabilities are separated inside the Swiggy MCP Discovery Adapter tab.
          </p>
        </div>

        <div className="space-y-3">
          {steps.map((s) => (
            <div
              key={s.num}
              className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 hover:border-[#FC8019] transition"
            >
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5">
                  {s.done ? (
                    <CheckCircle2 className="w-6 h-6 text-[#1BA672]" />
                  ) : (
                    <Circle className="w-6 h-6 text-gray-300" />
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold text-[#FC8019]">STEP {s.num}</p>
                  <h2 className="font-bold text-base text-[#202124]">{s.title}</h2>
                  <p className="text-xs text-gray-600 mt-0.5">{s.detail}</p>
                </div>
              </div>
              <Link
                href={s.href}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold shrink-0"
              >
                {s.cta}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
