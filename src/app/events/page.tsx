"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Edit3,
  MapPin,
  PlusCircle,
  Sparkles,
  Store,
  Trash2,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { formatINR, formatIndianDate } from "@/lib/format";
import type { PartyEvent } from "@/lib/types";

function EventsContent() {
  const { user, addToast } = useApp();
  const searchParams = useSearchParams();
  const selectedParam = searchParams.get("eventId");

  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(selectedParam);
  const [deleteTarget, setDeleteTarget] = useState<PartyEvent | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/events", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { events?: PartyEvent[] } | null) => {
        if (!active || !data?.events) return;
        setEvents(data.events);
        setSelectedId((prev) => prev || selectedParam || data.events![0]?.id || null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, selectedParam]);

  async function confirmDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/events/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      addToast(`Deleted "${deleteTarget.event_name}"`, "info");
      setEvents((prev) => prev.filter((e) => e.id !== deleteTarget.id));
      if (selectedId === deleteTarget.id) setSelectedId(null);
    } else {
      addToast("Failed to delete event", "error");
    }
  }

  const activeEvent = events.find((e) => e.id === selectedId) || events[0] || null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">My Campus Events</h1>
            <p className="text-sm text-gray-600">
              Manage your saved college events, dietary splits, budgets, and vendor workflows.
            </p>
          </div>
          <Link
            href="/create-event"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-sm font-semibold"
          >
            <PlusCircle className="w-4 h-4" />
            Create New Event
          </Link>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
            Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-10 text-center">
            <h2 className="text-lg font-bold text-[#202124]">No events created yet</h2>
            <p className="text-sm text-gray-600 mt-1">
              Create your first college event to unlock AI food planning and vendor matching.
            </p>
            <Link
              href="/create-event"
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-sm font-semibold"
            >
              Create Event
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {events.map((ev) => {
                const isSelected = activeEvent?.id === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedId(ev.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition ${
                      isSelected
                        ? "border-[#FC8019] bg-[#FFF4EC]/60 shadow-xs"
                        : "border-gray-200 bg-white hover:border-gray-300"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700">
                        {ev.event_category}
                      </span>
                      <span className="text-[11px] font-semibold capitalize px-2 py-0.5 rounded-full bg-emerald-50 text-[#1BA672]">
                        {ev.status.replace("_", " ")}
                      </span>
                    </div>
                    <h2 className="font-bold text-base text-[#202124] mt-2">{ev.event_name}</h2>
                    <p className="text-xs text-gray-600 mt-1">
                      {formatIndianDate(ev.event_date)} · {ev.attendee_count} pax ·{" "}
                      {formatINR(ev.total_budget)}
                    </p>
                  </button>
                );
              })}
            </div>

            {activeEvent && (
              <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <span className="text-xs font-semibold text-[#FC8019]">
                      {activeEvent.event_category}
                    </span>
                    <h2 className="font-heading text-xl font-bold text-[#202124] mt-0.5">
                      {activeEvent.event_name}
                    </h2>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                      {activeEvent.venue}, {activeEvent.college_name} · {activeEvent.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/create-event?editId=${activeEvent.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(activeEvent)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-[#F7F7F7]">
                    <p className="text-[11px] text-gray-500">Date &amp; Meal</p>
                    <p className="text-xs font-bold text-[#202124] mt-0.5 flex items-center gap-1">
                      <CalendarDays className="w-3.5 h-3.5 text-[#FC8019]" />
                      {formatIndianDate(activeEvent.event_date)}
                    </p>
                    <p className="text-[11px] text-gray-600">
                      {activeEvent.meal_time} @ {activeEvent.serving_time}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F7F7]">
                    <p className="text-[11px] text-gray-500">Attendees</p>
                    <p className="text-xs font-bold text-[#202124] mt-0.5 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#FC8019]" />
                      {activeEvent.attendee_count} expected
                    </p>
                    <p className="text-[11px] text-gray-600">
                      Veg: {activeEvent.vegetarian_count} · Jain: {activeEvent.jain_count}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FFF4EC]">
                    <p className="text-[11px] text-[#FC8019] font-semibold">Total Budget</p>
                    <p className="text-sm font-bold text-[#202124] mt-0.5">
                      {formatINR(activeEvent.total_budget)}
                    </p>
                    <p className="text-[11px] text-gray-600">
                      {formatINR(activeEvent.budget_per_person)} / person
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F7F7]">
                    <p className="text-[11px] text-gray-500">Status</p>
                    <p className="text-xs font-bold text-[#1BA672] mt-0.5 capitalize">
                      {activeEvent.status.replace("_", " ")}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs text-gray-700">
                  <p>
                    <strong>Cuisines:</strong> {activeEvent.cuisines.join(", ")}
                  </p>
                  <p>
                    <strong>Dietary Preferences:</strong>{" "}
                    {activeEvent.dietary_preferences.join(", ") || "Standard"}
                  </p>
                  <p>
                    <strong>Additional Services:</strong>{" "}
                    {activeEvent.additional_requirements.join(", ") || "None selected"}
                  </p>
                  {activeEvent.special_instructions && (
                    <p>
                      <strong>Special Instructions:</strong> {activeEvent.special_instructions}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-3 border-t border-gray-100">
                  <Link
                    href={`/ai-planner?eventId=${activeEvent.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate AI Food Plan
                  </Link>
                  <Link
                    href={`/vendors?eventId=${activeEvent.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202124] hover:bg-black text-white text-xs font-semibold"
                  >
                    <Store className="w-4 h-4" />
                    Find Matching Vendors
                  </Link>
                  <Link
                    href="/quotations"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-700"
                  >
                    View Quotations
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event?"
        description={`Are you sure you want to delete "${deleteTarget?.event_name}"? Related shortlists and quotations will also be removed.`}
        confirmLabel="Delete Event"
        onConfirm={confirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </AppShell>
  );
}

export default function EventsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading events...</div>}>
      <EventsContent />
    </Suspense>
  );
}
