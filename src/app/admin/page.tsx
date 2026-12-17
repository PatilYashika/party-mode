"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR, formatIndianDate } from "@/lib/format";
import type {
  Booking,
  PartyEvent,
  Quotation,
  Review,
  User,
  Vendor,
} from "@/lib/types";

interface AdminOverview {
  stats: {
    totalUsers: number;
    totalEvents: number;
    activeEventReadyVendors: number;
    totalQuotationRequests: number;
    confirmedBookings: number;
    grossOrderValue: number;
  };
  users: User[];
  events: PartyEvent[];
  vendors: Vendor[];
  quotations: Quotation[];
  bookings: Booking[];
  reviews: Review[];
}

export default function AdminDashboardPage() {
  const { user, refreshUser, addToast } = useApp();
  const [data, setData] = useState<AdminOverview | null>(null);
  const [tab, setTab] = useState<"vendors" | "quotations" | "bookings" | "users" | "reviews">(
    "vendors"
  );
  const [loading, setLoading] = useState(true);

  // Add demo vendor form
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [newVendor, setNewVendor] = useState({
    business_name: "",
    location: "Matunga, Mumbai",
    cuisines: "North Indian",
    price_per_plate_min: 115,
    price_per_plate_max: 160,
    minimum_order: 40,
    maximum_capacity: 300,
    has_jain: true,
    buffet_setup_available: true,
    serving_staff_available: true,
    event_ready_status: true,
  });

  const loadOverview = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        setData((await res.json()) as AdminOverview);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = Promise.resolve().then(() => {
      if (user?.role === "admin") {
        void loadOverview();
      } else {
        setLoading(false);
      }
    });
    void t;
  }, [user, loadOverview]);

  async function switchToAdmin() {
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "admin" }),
    });
    if (res.ok) {
      await refreshUser();
      addToast("Switched to Demo Admin", "success");
    }
  }

  async function toggleVendorFlag(vendor: Vendor, field: keyof Vendor, value: unknown) {
    const res = await fetch(`/api/vendors/${vendor.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: value }),
    });
    if (res.ok) {
      addToast(`Updated ${vendor.business_name}`, "success");
      loadOverview();
    }
  }

  async function createDemoVendor(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/vendors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...newVendor,
        cuisines: newVendor.cuisines.split(",").map((c) => c.trim()),
        has_vegetarian: true,
        capacity_verified: true,
        dietary_confirmed: newVendor.has_jain,
        additional_services_available: newVendor.buffet_setup_available,
      }),
    });
    if (res.ok) {
      addToast("New demo vendor added", "success");
      setShowAddVendor(false);
      setNewVendor({ ...newVendor, business_name: "" });
      loadOverview();
    } else {
      addToast("Failed to add vendor", "error");
    }
  }

  async function simulateQuoteResponse(q: Quotation, pricePP: number) {
    const res = await fetch(`/api/quotations/${q.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "simulate_vendor_response",
        price_per_plate: pricePP,
        vendor_notes: "Admin simulated demo vendor quote response.",
      }),
    });
    if (res.ok) {
      addToast("Simulated vendor quotation generated", "success");
      loadOverview();
    }
  }

  async function advanceBooking(bookingId: string) {
    const res = await fetch(`/api/bookings/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    if (res.ok) {
      addToast("Updated booking tracking status", "success");
      loadOverview();
    }
  }

  if (user && user.role !== "admin") {
    return (
      <AppShell>
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-4 mt-8">
          <ShieldCheck className="w-10 h-10 text-[#FC8019] mx-auto" />
          <h1 className="text-xl font-bold text-[#202124]">Admin Permissions Required</h1>
          <p className="text-sm text-gray-600">
            Admin controls are separated from student organiser permissions. Switch to the Demo Admin
            account to inspect or manage vendors, simulated quotes, and platform metrics.
          </p>
          <button
            type="button"
            onClick={switchToAdmin}
            className="px-5 py-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-sm font-semibold"
          >
            Switch to Demo Admin View
          </button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#1BA672]">
              Demo Platform Administration
            </span>
            <h1 className="font-heading text-2xl font-bold text-[#202124] mt-1">
              Swiggy Party Mode Admin Console
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowAddVendor((s) => !s)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Demo Vendor
          </button>
        </div>

        {/* 6 Admin Stats */}
        {data && (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            {[
              ["Total Users", data.stats.totalUsers],
              ["Total Events", data.stats.totalEvents],
              ["Event-Ready Vendors", data.stats.activeEventReadyVendors],
              ["Quotation Requests", data.stats.totalQuotationRequests],
              ["Confirmed Bookings", data.stats.confirmedBookings],
              ["Gross Order Value", formatINR(data.stats.grossOrderValue)],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-white rounded-2xl border border-gray-200 p-4">
                <p className="text-[11px] font-semibold text-gray-500">{label}</p>
                <p className="text-xl font-bold text-[#202124] mt-1">{val}</p>
              </div>
            ))}
          </div>
        )}

        {showAddVendor && (
          <form
            onSubmit={createDemoVendor}
            className="bg-white rounded-2xl border border-orange-200 p-5 space-y-4"
          >
            <h2 className="text-sm font-bold text-[#202124]">Add Fictional Demo Vendor</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <input
                type="text"
                required
                placeholder="Business Name (Demo)"
                value={newVendor.business_name}
                onChange={(e) => setNewVendor({ ...newVendor, business_name: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-300"
              />
              <input
                type="text"
                required
                placeholder="Location"
                value={newVendor.location}
                onChange={(e) => setNewVendor({ ...newVendor, location: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-300"
              />
              <input
                type="text"
                required
                placeholder="Cuisines (comma separated)"
                value={newVendor.cuisines}
                onChange={(e) => setNewVendor({ ...newVendor, cuisines: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-300"
              />
              <input
                type="number"
                placeholder="Min price/plate"
                value={newVendor.price_per_plate_min}
                onChange={(e) =>
                  setNewVendor({ ...newVendor, price_per_plate_min: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl border border-gray-300"
              />
              <input
                type="number"
                placeholder="Max capacity"
                value={newVendor.maximum_capacity}
                onChange={(e) =>
                  setNewVendor({ ...newVendor, maximum_capacity: Number(e.target.value) })
                }
                className="px-3 py-2 rounded-xl border border-gray-300"
              />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newVendor.event_ready_status}
                    onChange={(e) =>
                      setNewVendor({ ...newVendor, event_ready_status: e.target.checked })
                    }
                  />
                  Event-Ready
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={newVendor.has_jain}
                    onChange={(e) => setNewVendor({ ...newVendor, has_jain: e.target.checked })}
                  />
                  Jain
                </label>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
              >
                Save Demo Vendor
              </button>
              <button
                type="button"
                onClick={() => setShowAddVendor(false)}
                className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Admin Tabs */}
        <div className="flex flex-wrap gap-2 bg-white rounded-2xl border border-gray-200 p-2.5">
          {[
            ["vendors", "Vendors & Verification"],
            ["quotations", "Quotation Requests"],
            ["bookings", "Bookings & Tracking"],
            ["users", "Users & Events"],
            ["reviews", "Customer Feedback"],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setTab(k as typeof tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
                tab === k ? "bg-[#FC8019] text-white" : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {loading || !data ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500">
            Loading admin data...
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 overflow-hidden">
            {tab === "vendors" && (
              <div className="table-wrapper" role="region" aria-label="Manage vendors" tabIndex={0}>
                <table className="w-full text-left text-xs border-collapse min-w-[720px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="py-3 px-2">Vendor</th>
                      <th className="py-3 px-2">Price / Plate</th>
                      <th className="py-3 px-2">Capacity</th>
                      <th className="py-3 px-2">Event-Ready Badge</th>
                      <th className="py-3 px-2">Availability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.vendors.map((v) => (
                      <tr key={v.id}>
                        <td className="py-3 px-2 font-semibold text-[#202124]">
                          {v.business_name}
                        </td>
                        <td className="py-3 px-2">
                          {formatINR(v.price_per_plate_min)}–{formatINR(v.price_per_plate_max)}
                        </td>
                        <td className="py-3 px-2">
                          {v.minimum_order}–{v.maximum_capacity} pax
                        </td>
                        <td className="py-3 px-2">
                          <button
                            type="button"
                            onClick={() =>
                              toggleVendorFlag(v, "event_ready_status", !v.event_ready_status)
                            }
                            className={`px-2.5 py-1 rounded-full font-semibold ${
                              v.event_ready_status
                                ? "bg-emerald-50 text-[#1BA672]"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {v.event_ready_status ? "Event-Ready Partner" : "Standard Discovery"}
                          </button>
                        </td>
                        <td className="py-3 px-2">
                          <select
                            aria-label={`Availability for ${v.business_name}`}
                            value={v.availability_status}
                            onChange={(e) =>
                              toggleVendorFlag(v, "availability_status", e.target.value)
                            }
                            className="px-2 py-1 rounded-lg border border-gray-300"
                          >
                            <option value="available">available</option>
                            <option value="limited">limited</option>
                            <option value="unverified">unverified</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {tab === "quotations" && (
              <div className="space-y-3">
                {data.quotations.map((q) => (
                  <div
                    key={q.id}
                    className="p-4 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#202124]">
                        {q.event_name} — {q.vendor_name}
                      </p>
                      <p className="text-gray-600">
                        {q.quantity} pax · {formatINR(q.price_per_plate)}/plate · Total{" "}
                        {formatINR(q.total_amount)} · Status:{" "}
                        <strong className="uppercase">{q.status}</strong>
                      </p>
                    </div>
                    {q.status === "sent" && (
                      <button
                        type="button"
                        onClick={() => simulateQuoteResponse(q, q.price_per_plate)}
                        className="px-3.5 py-2 rounded-xl bg-[#FC8019] text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Generate Simulated Vendor Quote
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === "bookings" && (
              <div className="space-y-3">
                {data.bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl border border-gray-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#202124]">
                        {b.booking_reference} — {b.event_name}
                      </p>
                      <p className="text-gray-600">
                        {b.vendor_name} · {formatINR(b.total_amount)} · Stage:{" "}
                        <strong className="capitalize">{b.booking_status.replace(/_/g, " ")}</strong>
                      </p>
                    </div>
                    {b.booking_status !== "order_delivered" ? (
                      <button
                        type="button"
                        onClick={() => advanceBooking(b.id)}
                        className="px-3.5 py-2 rounded-xl bg-[#1BA672] text-white font-semibold"
                      >
                        Advance Tracking Stage
                      </button>
                    ) : (
                      <span className="text-[#1BA672] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Delivered
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === "users" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div className="space-y-2">
                  <h2 className="font-bold text-sm text-[#202124] flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#FC8019]" /> Registered Users
                  </h2>
                  {data.users.map((u) => (
                    <div key={u.id} className="p-3 rounded-xl bg-[#F7F7F7]">
                      <p className="font-bold">{u.name}</p>
                      <p className="text-gray-600">
                        {u.email} · {u.college} ({u.role})
                      </p>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <h2 className="font-bold text-sm text-[#202124]">Created Campus Events</h2>
                  {data.events.map((ev) => (
                    <div key={ev.id} className="p-3 rounded-xl bg-[#F7F7F7]">
                      <p className="font-bold">{ev.event_name}</p>
                      <p className="text-gray-600">
                        {formatIndianDate(ev.event_date)} · {ev.attendee_count} pax ·{" "}
                        {formatINR(ev.total_budget)} · {ev.status}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === "reviews" && (
              <div className="space-y-3 text-xs">
                {data.reviews.map((r) => (
                  <div key={r.id} className="p-4 rounded-xl bg-[#F7F7F7] space-y-1">
                    <p className="font-bold text-[#202124]">
                      {r.event_name} · Overall {r.overall_rating}★ by {r.user_name} ({r.college})
                    </p>
                    <p className="text-gray-700">{r.feedback}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
