"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bookmark,
  CalendarDays,
  CheckCircle2,
  IndianRupee,
  MapPin,
  PlusCircle,
  Sparkles,
  Star,
  Store,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR, formatIndianDate, formatIndianDateTime } from "@/lib/format";
import type { AppNotification, Booking, PartyEvent, Quotation, Vendor } from "@/lib/types";

interface DashboardPayload {
  stats: {
    totalEvents: number;
    upcomingEventsCount: number;
    confirmedBookings: number;
    totalBudgetManaged: number;
  };
  upcomingEvents: PartyEvent[];
  recentQuotations: Quotation[];
  recentBookings: Booking[];
  notifications: AppNotification[];
  recommendedVendors: Vendor[];
}

export default function DashboardPage() {
  const { user, addToast } = useApp();
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetch("/api/dashboard", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d as DashboardPayload);
      })
      .finally(() => setLoading(false));
  }, [user]);

  async function handleShortlist(vendorId: string) {
    const firstEvt = data?.upcomingEvents[0]?.id;
    const res = await fetch("/api/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: firstEvt, vendorId }),
    });
    if (res.ok) {
      const json = (await res.json()) as { alreadyShortlisted?: boolean };
      addToast(
        json.alreadyShortlisted ? "Already in your shortlist" : "Vendor shortlisted!",
        json.alreadyShortlisted ? "info" : "success"
      );
    } else {
      addToast("Please create an event first to shortlist", "error");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Welcome Hero Card */}
        <section className="relative overflow-hidden rounded-3xl bg-white border border-gray-200 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF4EC] text-[#FC8019] text-xs font-semibold">
                  <Sparkles className="w-3.5 h-3.5" />
                  {user?.committee_name} · {user?.college}
                </div>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#202124] mt-3">
                  Welcome back, {user?.name}!
                </h1>
                <p className="text-sm sm:text-base text-gray-600 mt-1.5 max-w-xl">
                  Plan your next college event. We&apos;ll take care of the food arrangements.
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/create-event"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white font-semibold text-sm shadow-xs transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  Create New Event
                </Link>
                <Link
                  href="/vendors"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-[#202124] font-semibold text-sm transition"
                >
                  <Store className="w-4 h-4 text-[#FC8019]" />
                  Explore Restaurants
                </Link>
                <Link
                  href="/ai-planner"
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#FFF4EC] hover:bg-orange-100 text-[#FC8019] font-semibold text-sm transition"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Food Planner
                </Link>
              </div>
            </div>
            <div className="lg:col-span-4 h-48 lg:h-auto relative">
              <img
                src="/images/hero-feast.jpg"
                alt="College campus catering spread"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-end p-4">
                <span className="text-xs font-medium text-white">
                  Bulk Catering &amp; Event Discovery · 20–500 Guests
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Row */}
        <section aria-label="Dashboard statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: "Total Events",
              value: loading ? "—" : String(data?.stats.totalEvents ?? 0),
              sub: "All planned campus events",
              icon: CalendarDays,
              color: "text-[#FC8019] bg-[#FFF4EC]",
            },
            {
              label: "Upcoming Events",
              value: loading ? "—" : String(data?.stats.upcomingEventsCount ?? 0),
              sub: "Active planning or booked",
              icon: Users,
              color: "text-blue-600 bg-blue-50",
            },
            {
              label: "Confirmed Bookings",
              value: loading ? "—" : String(data?.stats.confirmedBookings ?? 0),
              sub: "Simulated demo orders",
              icon: CheckCircle2,
              color: "text-[#1BA672] bg-emerald-50",
            },
            {
              label: "Total Food Budget Managed",
              value: loading ? "—" : formatINR(data?.stats.totalBudgetManaged ?? 0),
              sub: "Across active events",
              icon: IndianRupee,
              color: "text-purple-600 bg-purple-50",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex items-start justify-between"
              >
                <div>
                  <p className="text-xs font-semibold text-gray-500">{stat.label}</p>
                  <p className="text-2xl font-bold text-[#202124] mt-1">{stat.value}</p>
                  <p className="text-[11px] text-gray-500 mt-1">{stat.sub}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Upcoming Events */}
          <section className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#202124]">Upcoming Events</h2>
                <p className="text-xs text-gray-500">Track food planning status and jump into vendor selection</p>
              </div>
              <Link href="/events" className="text-xs font-semibold text-[#FC8019] hover:underline">
                View all events →
              </Link>
            </div>

            {loading ? (
              <p className="text-sm text-gray-500 py-6">Loading your events...</p>
            ) : !data?.upcomingEvents.length ? (
              <div className="text-center py-8 border border-dashed border-gray-200 rounded-2xl">
                <p className="text-sm font-semibold text-gray-700">No upcoming events yet</p>
                <p className="text-xs text-gray-500 mt-1">
                  Start by creating a college fest, hackathon, or workshop event.
                </p>
                <Link
                  href="/create-event"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
                >
                  Create New Event
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.upcomingEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-gray-200 p-4 hover:border-[#FC8019] transition flex flex-col justify-between bg-[#F7F7F7]/50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700">
                          {ev.event_category}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                            ev.status === "booked"
                              ? "bg-emerald-50 text-[#1BA672]"
                              : ev.status === "quotations_requested"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-[#FFF4EC] text-[#FC8019]"
                          }`}
                        >
                          {ev.status.replace("_", " ")}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-[#202124] mt-2.5">{ev.event_name}</h3>
                      <div className="mt-2 space-y-1 text-xs text-gray-600">
                        <p className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-[#FC8019]" />
                          {formatIndianDate(ev.event_date)} · {ev.meal_time} ({ev.serving_time})
                        </p>
                        <p className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                          {ev.venue}, {ev.college_name}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-200 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-[#202124]">
                          {ev.attendee_count} pax · {formatINR(ev.total_budget)}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          {formatINR(ev.budget_per_person)}/person
                          {ev.jain_count > 0 ? ` · ${ev.jain_count} Jain` : ""}
                        </p>
                      </div>
                      <Link
                        href={`/events?eventId=${ev.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-[#FC8019] text-xs font-semibold text-[#202124]"
                      >
                        View details
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent Activity */}
          <section className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-[#202124] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#FC8019]" />
                Recent Activity
              </h2>
            </div>
            <div className="space-y-3">
              {data?.notifications?.length ? (
                data.notifications.slice(0, 6).map((n) => (
                  <Link
                    key={n.id}
                    href={n.link || "/dashboard"}
                    className="block p-3 rounded-xl bg-[#F7F7F7] hover:bg-[#FFF4EC] transition"
                  >
                    <p className="text-xs font-semibold text-[#202124]">{n.title}</p>
                    <p className="text-[11px] text-gray-600 mt-0.5 line-clamp-2">{n.message}</p>
                    <p className="text-[10px] text-gray-400 mt-1">
                      {formatIndianDateTime(n.created_at)}
                    </p>
                  </Link>
                ))
              ) : (
                <p className="text-xs text-gray-500">Activity updates will appear here as you plan events.</p>
              )}
            </div>
          </section>
        </div>

        {/* Recommended Vendors */}
        <section className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#202124]">
                Recommended Event-Ready Partners (Demo)
              </h2>
              <p className="text-xs text-gray-500">
                Fictional prototype partners matched to your upcoming campus event preferences
              </p>
            </div>
            <Link href="/vendors" className="text-xs font-semibold text-[#FC8019] hover:underline">
              Explore all vendors →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {(data?.recommendedVendors || []).slice(0, 3).map((v) => (
              <div
                key={v.id}
                className="rounded-2xl border border-gray-200 overflow-hidden bg-white hover:shadow-md transition flex flex-col"
              >
                <div className="relative h-44">
                  <img
                    src={v.image_url}
                    alt={v.business_name}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1BA672] text-white text-[11px] font-semibold shadow">
                    Event-Ready Partner
                  </span>
                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-white/95 text-[#202124] text-xs font-bold flex items-center gap-1 shadow">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {v.rating}
                  </span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-base text-[#202124]">{v.business_name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{v.cuisines.join(" · ")}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                      <span className="px-2 py-0.5 rounded-md bg-[#FFF4EC] text-[#FC8019] font-semibold">
                        From {formatINR(v.price_per_plate_min)}/plate
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                        {v.minimum_order}–{v.maximum_capacity} pax
                      </span>
                      {v.has_jain && (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#1BA672] font-medium">
                          Jain Option
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center gap-2">
                    <Link
                      href={`/vendors/${v.id}`}
                      className="flex-1 text-center py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold transition"
                    >
                      View Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleShortlist(v.id)}
                      className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      Shortlist
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
