"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquarePlus,
  PackageCheck,
  Phone,
  Printer,
  Star,
  Truck,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR, formatIndianDate, formatIndianDateTime } from "@/lib/format";
import type { Booking, TrackingEntry, TrackingStageKey } from "@/lib/types";

interface BookingWithTracking extends Booking {
  tracking: TrackingEntry[];
  has_review?: boolean;
}

const ALL_STAGES: { key: TrackingStageKey; label: string }[] = [
  { key: "booking_confirmed", label: "Booking Confirmed" },
  { key: "vendor_preparing", label: "Vendor Preparing" },
  { key: "preparation_completed", label: "Prep Completed" },
  { key: "order_dispatched", label: "Order Dispatched" },
  { key: "delivery_partner_assigned", label: "Partner Assigned" },
  { key: "order_arriving", label: "Order Arriving" },
  { key: "order_delivered", label: "Order Delivered" },
];

const FEEDBACK_TAGS = [
  "On-time delivery",
  "Hot & fresh",
  "Generous portions",
  "Dedicated Jain arrangement",
  "Transparent pricing",
  "Great coordination",
];

function BookingsContent() {
  const { user, addToast } = useApp();
  const searchParams = useSearchParams();
  const refParam = searchParams.get("ref");
  const confirmedParam = searchParams.get("confirmed");

  const [bookings, setBookings] = useState<BookingWithTracking[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  // Feedback modal
  const [reviewBooking, setReviewBooking] = useState<BookingWithTracking | null>(null);
  const reviewRef = useRef<HTMLDialogElement>(null);
  const [ratings, setRatings] = useState({
    food_quality: 5,
    taste: 5,
    quantity: 5,
    timeliness: 5,
    pricing_transparency: 5,
    vendor_coordination: 5,
  });
  const [selectedTags, setSelectedTags] = useState<string[]>([
    "On-time delivery",
    "Dedicated Jain arrangement",
  ]);
  const [feedbackText, setFeedbackText] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBookings = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { bookings: BookingWithTracking[] };
        const list = data.bookings || [];
        setBookings(list);
        if (refParam) {
          const match = list.find((b) => b.booking_reference === refParam);
          if (match) setSelectedId(match.id);
        } else {
          setSelectedId((prev) => prev || list[0]?.id || "");
        }
      }
    } finally {
      setLoading(false);
    }
  }, [refParam]);

  useEffect(() => {
    if (user) {
      void Promise.resolve().then(() => loadBookings());
    }
  }, [user, loadBookings]);

  useEffect(() => {
    const dialog = reviewRef.current;
    if (!dialog) return;
    if (reviewBooking && !dialog.open) dialog.showModal();
    else if (!reviewBooking && dialog.open) dialog.close();
  }, [reviewBooking]);

  async function advanceStage(booking: BookingWithTracking, targetStage?: TrackingStageKey) {
    const res = await fetch(`/api/bookings/${booking.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(targetStage ? { stage: targetStage } : {}),
    });
    if (res.ok) {
      addToast("Simulated tracking status updated!", "success");
      await loadBookings();
    } else {
      addToast("Failed to update tracking stage", "error");
    }
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!reviewBooking) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_id: reviewBooking.id,
          ...ratings,
          tags: selectedTags,
          feedback: feedbackText,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        addToast(data.error || "Failed to submit feedback", "error");
        return;
      }
      addToast("Thank you! Your review is saved on the vendor's profile.", "success");
      setReviewBooking(null);
      setFeedbackText("");
      await loadBookings();
    } finally {
      setSubmittingReview(false);
    }
  }

  const activeBooking = bookings.find((b) => b.id === selectedId) || bookings[0] || null;
  const activeStageIdx = activeBooking
    ? ALL_STAGES.findIndex((s) => s.key === activeBooking.booking_status)
    : 0;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">
              My Bookings &amp; Order Tracking
            </h1>
            <p className="text-sm text-gray-600">
              View confirmed bulk catering orders, track simulated fulfilment stages, and submit post-event feedback.
            </p>
          </div>
          {activeBooking && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-semibold text-[#202124]"
            >
              <Printer className="w-4 h-4 text-[#FC8019]" />
              Print / Save Summary
            </button>
          )}
        </div>

        {confirmedParam === "1" && activeBooking && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 no-print">
            <CheckCircle2 className="w-6 h-6 text-[#1BA672] shrink-0" />
            <div>
              <p className="text-sm font-bold">
                Bulk Booking Confirmed! Reference: {activeBooking.booking_reference}
              </p>
              <p className="text-xs">
                Simulated demo confirmation saved. Advance the simulated fulfilment stages below to test
                tracking and post-event feedback.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500">
            Loading bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
            <PackageCheck className="w-8 h-8 text-gray-400 mx-auto" />
            <h2 className="text-lg font-bold text-[#202124]">No bookings yet</h2>
            <p className="text-xs text-gray-600">
              Accept a quotation to complete a simulated bulk food booking.
            </p>
            <Link
              href="/quotations"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
            >
              Go to Quotations
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bookings List */}
            <div className="lg:col-span-4 space-y-3 no-print">
              {bookings.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setSelectedId(b.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition ${
                    activeBooking?.id === b.id
                      ? "border-[#FC8019] bg-[#FFF4EC]/60 shadow-xs"
                      : "border-gray-200 bg-white hover:border-gray-300"
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#FC8019]">{b.booking_reference}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-[#1BA672] capitalize">
                      {b.booking_status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h2 className="font-bold text-sm text-[#202124] mt-1.5">{b.event_name}</h2>
                  <p className="text-xs text-gray-600 mt-0.5">{b.vendor_name}</p>
                  <p className="text-xs font-semibold text-[#202124] mt-2">
                    {formatIndianDate(b.event_date)} · {b.attendee_count} pax ·{" "}
                    {formatINR(b.total_amount)}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Booking Details + Tracking */}
            {activeBooking && (
              <div className="lg:col-span-8 space-y-5">
                <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs print-card space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#202124] text-white text-[11px] font-semibold">
                          Ref: {activeBooking.booking_reference}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold">
                          Simulated Tracking &amp; Payment
                        </span>
                      </div>
                      <h2 className="font-heading text-xl font-bold text-[#202124] mt-2">
                        {activeBooking.event_name}
                      </h2>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Vendor: <strong>{activeBooking.vendor_name}</strong> ·{" "}
                        {activeBooking.venue}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-gray-500">Total Amount</p>
                      <p className="text-2xl font-bold text-[#FC8019]">
                        {formatINR(activeBooking.total_amount)}
                      </p>
                      <p className="text-[11px] text-[#1BA672] font-semibold uppercase">
                        {activeBooking.payment_status.replace("_", " ")} ({activeBooking.payment_method})
                      </p>
                    </div>
                  </div>

                  {/* 7-Stage Progress Bar */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#202124] flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-[#FC8019]" />
                        Order Fulfilment Progress (Simulated)
                      </h3>
                      <div className="flex flex-wrap gap-2 no-print">
                        {activeBooking.booking_status !== "order_delivered" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => advanceStage(activeBooking)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              Advance Next Stage
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => advanceStage(activeBooking, "order_delivered")}
                              className="px-3.5 py-1.5 rounded-xl bg-[#1BA672] hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              Mark Delivered
                            </button>
                          </>
                        ) : !activeBooking.has_review ? (
                          <button
                            type="button"
                            onClick={() => setReviewBooking(activeBooking)}
                            className="px-4 py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <MessageSquarePlus className="w-4 h-4" />
                            Submit Post-Event Feedback
                          </button>
                        ) : (
                          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-[#1BA672] text-xs font-semibold">
                            ✓ Feedback Submitted
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-7 gap-2">
                      {ALL_STAGES.map((st, idx) => {
                        const completed = idx <= activeStageIdx;
                        const current = idx === activeStageIdx;
                        return (
                          <div
                            key={st.key}
                            className={`p-2.5 rounded-xl border text-center text-[11px] ${
                              current
                                ? "border-[#FC8019] bg-[#FFF4EC] font-bold text-[#202124]"
                                : completed
                                  ? "border-emerald-200 bg-emerald-50 text-[#1BA672] font-semibold"
                                  : "border-gray-200 text-gray-400"
                            }`}
                          >
                            <span className="block mb-1">{completed ? "✓" : idx + 1}</span>
                            <span className="leading-tight block">{st.label}</span>
                          </div>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-gray-500">
                      Distinct from live Swiggy last-mile rider telemetry: bulk catering tracking
                      simulates kitchen prep, thermal dispatch, and venue delivery milestones.
                    </p>
                  </div>

                  {/* Tracking Log & Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                    <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2 text-xs">
                      <h4 className="font-bold text-[#202124]">Confirmed Menu &amp; Details</h4>
                      <p>
                        <strong>Event Date &amp; Time:</strong>{" "}
                        {formatIndianDate(activeBooking.event_date)} at {activeBooking.serving_time}
                      </p>
                      <p>
                        <strong>Attendees:</strong> {activeBooking.attendee_count} (Veg:{" "}
                        {activeBooking.vegetarian_count}, Jain: {activeBooking.jain_count})
                      </p>
                      <ul className="list-disc pl-4 space-y-0.5 text-gray-700 pt-1">
                        {activeBooking.confirmed_menu.map((m, i) => (
                          <li key={i}>{m.name}</li>
                        ))}
                      </ul>
                      <p className="pt-2 border-t border-gray-200 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#FC8019]" />
                        Support / Vendor Contact: {activeBooking.vendor_phone}
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl border border-gray-200 space-y-2.5 text-xs">
                      <h4 className="font-bold text-[#202124] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FC8019]" />
                        Fulfilment Timeline
                      </h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {activeBooking.tracking.map((t) => (
                          <div key={t.id} className="border-l-2 border-[#FC8019] pl-3 py-0.5">
                            <p className="font-semibold text-[#202124]">{t.status_label}</p>
                            <p className="text-[11px] text-gray-600">{t.description}</p>
                            <p className="text-[10px] text-gray-400">
                              {formatIndianDateTime(t.timestamp)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Feedback Modal */}
      <dialog
        ref={reviewRef}
        aria-labelledby="review-title"
        onCancel={(e) => {
          e.preventDefault();
          setReviewBooking(null);
        }}
        className="w-full max-w-xl bg-white rounded-2xl"
      >
        {reviewBooking && (
          <form onSubmit={submitFeedback} className="p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h1 id="review-title" className="text-lg font-bold text-[#202124]">
                  Submit Post-Event Feedback
                </h1>
                <p className="text-xs text-gray-500">
                  {reviewBooking.vendor_name} · {reviewBooking.event_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {(
                [
                  ["food_quality", "Food Quality"],
                  ["taste", "Taste"],
                  ["quantity", "Quantity Sufficiency"],
                  ["timeliness", "Timeliness"],
                  ["pricing_transparency", "Pricing Transparency"],
                  ["vendor_coordination", "Vendor Coordination"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="p-3 rounded-xl bg-[#F7F7F7]">
                  <p className="font-semibold text-gray-700 mb-1.5">{label}</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRatings((prev) => ({ ...prev, [key]: star }))}
                        aria-label={`${label}: ${star} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= ratings[key]
                              ? "fill-amber-400 text-amber-400"
                              : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-700 mb-1.5">Highlight Tags</p>
              <div className="flex flex-wrap gap-2">
                {FEEDBACK_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() =>
                        setSelectedTags((prev) =>
                          prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs border ${
                        active
                          ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019] font-semibold"
                          : "border-gray-200 text-gray-600"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="rev-text" className="block text-xs font-semibold text-gray-700 mb-1">
                Short Written Review
              </label>
              <textarea
                id="rev-text"
                rows={3}
                required
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                placeholder="Share how the food quality, Jain separation, and delivery timing went..."
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingReview}
                className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold"
              >
                {submittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </AppShell>
  );
}

export default function BookingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading bookings...</div>}>
      <BookingsContent />
    </Suspense>
  );
}
