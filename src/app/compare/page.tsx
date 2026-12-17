"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  Bookmark,
  Check,
  FileText,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { QuotationModal } from "@/components/QuotationModal";
import { formatINR } from "@/lib/format";
import type { EventServiceItem, PartyEvent, Quotation, Vendor } from "@/lib/types";

export default function CompareVendorsPage() {
  const router = useRouter();
  const { user, compareIds, toggleCompare, addToast } = useApp();

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState("");
  const [addVendorId, setAddVendorId] = useState("");
  const [quoteVendor, setQuoteVendor] = useState<Vendor | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/vendors", { cache: "no-store" }).then((r) => r.json()),
      user ? fetch("/api/events", { cache: "no-store" }).then((r) => r.json()) : Promise.resolve({ events: [] }),
      user ? fetch("/api/quotations", { cache: "no-store" }).then((r) => r.json()) : Promise.resolve({ quotations: [] }),
      fetch("/api/services", { cache: "no-store" }).then((r) => r.json()),
    ]).then(([vData, eData, qData, sData]) => {
      setVendors(vData.vendors || []);
      const evList: PartyEvent[] = eData.events || [];
      setEvents(evList);
      if (evList.length > 0) setSelectedEventId(evList[0].id);
      setQuotations(qData.quotations || []);
      setServices(sData.services || []);
    });
  }, [user]);

  const comparedVendors = useMemo(
    () =>
      compareIds
        .map((id) => vendors.find((v) => v.id === id))
        .filter((v): v is Vendor => Boolean(v)),
    [compareIds, vendors]
  );

  const availableToAdd = vendors.filter((v) => !compareIds.includes(v.id));
  const activeEvent = events.find((e) => e.id === selectedEventId) || null;
  const attendees = activeEvent?.attendee_count || 250;
  const budgetPP = activeEvent?.budget_per_person || 120;

  // Determine supported highlights from displayed data
  const minPrice = Math.min(...comparedVendors.map((v) => v.price_per_plate_min));
  const maxCapacity = Math.max(...comparedVendors.map((v) => v.maximum_capacity));
  const maxRating = Math.max(...comparedVendors.map((v) => v.rating));

  const bestBudgetVendor =
    comparedVendors.find((v) => v.price_per_plate_min === minPrice) || comparedVendors[0];
  const highestCapVendor =
    comparedVendors.find((v) => v.maximum_capacity === maxCapacity && v.id !== bestBudgetVendor?.id) ||
    comparedVendors.find((v) => v.maximum_capacity === maxCapacity);
  const bestRatedVendor = comparedVendors.find((v) => v.rating === maxRating);

  async function selectPreferred(vendor: Vendor) {
    const res = await fetch("/api/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: selectedEventId || undefined, vendorId: vendor.id }),
    });
    if (res.ok) addToast(`Marked ${vendor.business_name} as preferred shortlist`, "success");
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">
              Side-by-Side Vendor Comparison
            </h1>
            <p className="text-sm text-gray-600">
              Compare 2 to 4 vendors across per-plate pricing, capacity, dietary support, and services.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {events.length > 0 && (
              <select
                aria-label="Event context for total calculation"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.event_name} ({ev.attendee_count} pax · {formatINR(ev.budget_per_person)}/pp)
                  </option>
                ))}
              </select>
            )}
            {comparedVendors.length < 4 && availableToAdd.length > 0 && (
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Add vendor to compare"
                  value={addVendorId}
                  onChange={(e) => setAddVendorId(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs max-w-[200px]"
                >
                  <option value="">+ Add another vendor...</option>
                  {availableToAdd.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.business_name} ({formatINR(v.price_per_plate_min)})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!addVendorId}
                  onClick={() => {
                    if (addVendorId) {
                      toggleCompare(addVendorId);
                      setAddVendorId("");
                    }
                  }}
                  className="px-3 py-2 rounded-xl bg-[#FC8019] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            )}
          </div>
        </div>

        {/* AI Comparison Summary */}
        {comparedVendors.length >= 2 && bestBudgetVendor && (
          <div className="bg-[#FFF4EC] border border-orange-200 rounded-2xl p-5 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-[#FC8019] shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs sm:text-sm text-[#202124]">
              <p className="font-bold">AI Comparison Summary</p>
              <p>
                Based on your {attendees}-attendee event targeting {formatINR(budgetPP)}/person,{" "}
                <strong>{bestBudgetVendor.business_name}</strong> is the best budget match at{" "}
                <strong>{formatINR(bestBudgetVendor.price_per_plate_min)}/plate</strong> (estimated{" "}
                {formatINR(bestBudgetVendor.price_per_plate_min * attendees)} total)
                {highestCapVendor
                  ? `, while ${highestCapVendor.business_name} offers a stated capacity up to ${highestCapVendor.maximum_capacity} attendees${highestCapVendor.serving_staff_available ? " with serving staff and buffet setup" : ""}`
                  : ""}
                {bestRatedVendor ? `. Highest rated in this comparison: ${bestRatedVendor.business_name} (${bestRatedVendor.rating}★).` : "."}
              </p>
              <p className="text-[11px] text-gray-600">
                Basis: Calculated directly from the recorded per-plate minimums, stated bulk capacities, and
                service flags shown in the table below.
              </p>
            </div>
          </div>
        )}

        {comparedVendors.length < 2 ? (
          <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#202124]">
              Select at least 2 vendors to compare side by side
            </h2>
            <p className="text-xs text-gray-600">
              Use the &quot;+ Add another vendor&quot; menu above or browse the Vendor Marketplace.
            </p>
            <Link
              href="/vendors"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
            >
              Browse Vendors
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-3xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="table-wrapper" role="region" aria-label="Vendor comparison table" tabIndex={0}>
              <table className="w-full text-left border-collapse min-w-[760px]">
                <thead>
                  <tr className="border-b border-gray-200 bg-[#F7F7F7]">
                    <th className="p-4 text-xs font-bold text-gray-600 w-48 sticky left-0 bg-[#F7F7F7] z-10">
                      Attribute
                    </th>
                    {comparedVendors.map((v) => (
                      <th key={v.id} className="p-4 align-top min-w-[210px]">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/vendors/${v.id}`}
                              className="font-bold text-sm text-[#202124] hover:text-[#FC8019]"
                            >
                              {v.business_name}
                            </Link>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {v.price_per_plate_min === minPrice && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1BA672] text-white text-[10px] font-semibold">
                                  <Award className="w-3 h-3" /> Best Budget Match
                                </span>
                              )}
                              {v.maximum_capacity === maxCapacity && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-semibold">
                                  Highest Capacity
                                </span>
                              )}
                              {v.rating === maxRating && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-semibold">
                                  Best Rated
                                </span>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleCompare(v.id)}
                            aria-label={`Remove ${v.business_name} from comparison`}
                            className="p-1 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Price per Plate
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 font-bold text-[#FC8019] text-sm">
                        {formatINR(v.price_per_plate_min)} – {formatINR(v.price_per_plate_max)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Est. Total ({attendees} pax)
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 font-bold text-[#202124]">
                        {formatINR(v.price_per_plate_min * attendees)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">Cuisine</th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 text-gray-700">
                        {v.cuisines.join(", ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Sample Menu / Package
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 text-gray-700">
                        {v.packages?.[0]?.menu_items.slice(0, 4).join(", ") || "Custom quote menu"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Min Order Quantity
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 text-gray-700">
                        {v.minimum_order} plates
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Max Stated Capacity
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 font-semibold text-[#202124]">
                        {v.maximum_capacity} plates
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">Ratings</th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 font-semibold">
                        <span className="inline-flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {v.rating} ({v.review_count})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Dietary Options
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 text-gray-700">
                        {v.dietary_options.join(", ")}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Delivery Availability
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 text-gray-700">
                        Up to {v.delivery_radius_km} km ({v.delivery_distance_km} km away)
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Buffet Setup
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4">
                        {v.buffet_setup_available ? (
                          <span className="inline-flex items-center gap-1 text-[#1BA672] font-semibold">
                            <Check className="w-4 h-4" /> Available
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-gray-400">
                            <X className="w-4 h-4" /> Not offered
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Serving Staff
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4">
                        {v.serving_staff_available ? (
                          <span className="inline-flex items-center gap-1 text-[#1BA672] font-semibold">
                            <Check className="w-4 h-4" /> Available
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-gray-400">
                            <X className="w-4 h-4" /> Not offered
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Food Tasting
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4">
                        {v.food_tasting_available
                          ? v.tasting_charge > 0
                            ? `Available (${formatINR(v.tasting_charge)})`
                            : "Complimentary"
                          : "Not offered"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Quotation Status
                    </th>
                    {comparedVendors.map((v) => {
                      const q = quotations.find(
                        (item) =>
                          item.vendor_id === v.id &&
                          (!selectedEventId || item.event_id === selectedEventId)
                      );
                      return (
                        <td key={v.id} className="p-4">
                          {q ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#1BA672] font-semibold capitalize">
                              {q.status} ({formatINR(q.total_amount)})
                            </span>
                          ) : (
                            <span className="text-gray-500">Not requested yet</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <th className="p-4 font-semibold text-gray-600 sticky left-0 bg-white">
                      Actions
                    </th>
                    {comparedVendors.map((v) => (
                      <td key={v.id} className="p-4 space-y-2">
                        <button
                          type="button"
                          onClick={() => setQuoteVendor(v)}
                          className="w-full py-2 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          Request Quote
                        </button>
                        <button
                          type="button"
                          onClick={() => selectPreferred(v)}
                          className="w-full py-2 px-3 rounded-xl border border-gray-300 hover:bg-gray-50 text-[#202124] font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <Bookmark className="w-3.5 h-3.5 text-[#FC8019]" />
                          Select Preferred
                        </button>
                        <Link
                          href={`/vendors/${v.id}`}
                          className="block text-center text-[#FC8019] font-semibold hover:underline"
                        >
                          View Profile →
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <QuotationModal
        open={Boolean(quoteVendor)}
        vendor={quoteVendor}
        events={events}
        services={services}
        defaultEventId={selectedEventId}
        onClose={() => setQuoteVendor(null)}
        onSuccess={() => router.push("/quotations")}
      />
    </AppShell>
  );
}
