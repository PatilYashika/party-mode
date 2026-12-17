"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  Utensils,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { QuotationModal } from "@/components/QuotationModal";
import { formatINR, formatIndianDate } from "@/lib/format";
import type { EventServiceItem, FoodTasting, PartyEvent, Quotation, Vendor } from "@/lib/types";

export default function QuotationsPage() {
  const router = useRouter();
  const { user, addToast } = useApp();

  const [tab, setTab] = useState<"quotations" | "tastings">("quotations");
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [tastings, setTastings] = useState<FoodTasting[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  const [newQuoteVendor, setNewQuoteVendor] = useState<Vendor | null>(null);
  const [checkoutQuote, setCheckoutQuote] = useState<Quotation | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<
    "upi" | "card" | "netbanking" | "pay_on_terms"
  >("upi");
  const [bookingBusy, setBookingBusy] = useState(false);

  const checkoutRef = useRef<HTMLDialogElement>(null);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, tRes, vRes, eRes, sRes] = await Promise.all([
        fetch("/api/quotations", { cache: "no-store" }),
        fetch("/api/tastings", { cache: "no-store" }),
        fetch("/api/vendors", { cache: "no-store" }),
        fetch("/api/events", { cache: "no-store" }),
        fetch("/api/services", { cache: "no-store" }),
      ]);
      if (qRes.ok) setQuotations(((await qRes.json()) as { quotations: Quotation[] }).quotations || []);
      if (tRes.ok) setTastings(((await tRes.json()) as { tastings: FoodTasting[] }).tastings || []);
      if (vRes.ok) setVendors(((await vRes.json()) as { vendors: Vendor[] }).vendors || []);
      if (eRes.ok) setEvents(((await eRes.json()) as { events: PartyEvent[] }).events || []);
      if (sRes.ok) setServices(((await sRes.json()) as { services: EventServiceItem[] }).services || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void Promise.resolve().then(() => loadAll());
    }
  }, [user, loadAll]);

  useEffect(() => {
    const dialog = checkoutRef.current;
    if (!dialog) return;
    if (checkoutQuote && !dialog.open) dialog.showModal();
    else if (!checkoutQuote && dialog.open) dialog.close();
  }, [checkoutQuote]);

  async function updateQuotation(id: string, payload: Record<string, unknown>, msg: string) {
    const res = await fetch(`/api/quotations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      addToast(msg, "success");
      await loadAll();
    } else {
      addToast("Failed to update quotation", "error");
    }
  }

  async function confirmBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!checkoutQuote) return;
    setBookingBusy(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quotation_id: checkoutQuote.id,
          payment_method: paymentMethod,
        }),
      });
      const data = (await res.json()) as {
        booking?: { booking_reference: string };
        error?: string;
      };
      if (!res.ok) {
        addToast(data.error || "Could not complete booking", "error");
        return;
      }
      addToast(`Booking ${data.booking?.booking_reference} confirmed!`, "success");
      setCheckoutQuote(null);
      router.push(`/bookings?ref=${data.booking?.booking_reference}&confirmed=1`);
    } finally {
      setBookingBusy(false);
    }
  }

  async function updateTastingStatus(id: string, status: string) {
    const res = await fetch("/api/tastings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      addToast(`Tasting updated to ${status}`, "success");
      loadAll();
    }
  }

  const filteredQuotes =
    statusFilter === "all"
      ? quotations
      : quotations.filter((q) => q.status === statusFilter);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">
              Quotations &amp; Food Tastings
            </h1>
            <p className="text-sm text-gray-600">
              Review itemised vendor quotes, compare packages, request changes, and confirm bulk bookings.
            </p>
          </div>
          {vendors.length > 0 && (
            <button
              type="button"
              onClick={() => setNewQuoteVendor(vendors[0])}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" />
              Request New Quotation
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-gray-200 p-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab("quotations")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                tab === "quotations"
                  ? "bg-[#FC8019] text-white"
                  : "bg-[#F7F7F7] text-gray-700 hover:bg-gray-200"
              }`}
            >
              Quotations ({quotations.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("tastings")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                tab === "tastings"
                  ? "bg-[#FC8019] text-white"
                  : "bg-[#F7F7F7] text-gray-700 hover:bg-gray-200"
              }`}
            >
              Food Tasting Requests ({tastings.length})
            </button>
          </div>

          {tab === "quotations" && (
            <select
              aria-label="Filter quotations by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs"
            >
              <option value="all">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="received">Received</option>
              <option value="under_review">Under Review</option>
              <option value="accepted">Accepted</option>
              <option value="rejected">Rejected</option>
            </select>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500">
            Loading quotations...
          </div>
        ) : tab === "quotations" ? (
          filteredQuotes.length === 0 ? (
            <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
              <FileText className="w-8 h-8 text-gray-400 mx-auto" />
              <h2 className="text-lg font-bold text-[#202124]">No quotations in this view</h2>
              <p className="text-xs text-gray-600">
                Browse Event-Ready Partners and request a custom quotation for your college event.
              </p>
              <Link
                href="/vendors"
                className="inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
              >
                Discover Vendors
              </Link>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredQuotes.map((q) => (
                <article
                  key={q.id}
                  className="bg-white rounded-3xl border border-gray-200 p-6 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase ${
                            q.status === "accepted"
                              ? "bg-emerald-50 text-[#1BA672]"
                              : q.status === "received"
                                ? "bg-blue-50 text-blue-700"
                                : q.status === "rejected"
                                  ? "bg-red-50 text-red-600"
                                  : "bg-[#FFF4EC] text-[#FC8019]"
                          }`}
                        >
                          {q.status.replace("_", " ")}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-600 text-[11px] font-medium">
                          Simulated Demo Quotation
                        </span>
                      </div>
                      <h2 className="font-bold text-lg text-[#202124] mt-2">{q.vendor_name}</h2>
                      <p className="text-xs text-gray-600">
                        Event: <strong>{q.event_name}</strong> · {formatIndianDate(q.event_date)} at{" "}
                        {q.delivery_time} · {q.venue}
                      </p>
                    </div>

                    <div className="text-left sm:text-right">
                      <p className="text-xs text-gray-500">Total Estimated Amount</p>
                      <p className="text-2xl font-bold text-[#FC8019]">{formatINR(q.total_amount)}</p>
                      <p className="text-[11px] text-gray-500">
                        {formatINR(q.price_per_plate)}/plate × {q.quantity} pax · Valid till{" "}
                        {formatIndianDate(q.validity_date)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    {/* Itemised Menu */}
                    <div className="lg:col-span-6 space-y-2">
                      <h3 className="text-xs font-bold text-gray-500 uppercase">Itemised Menu</h3>
                      <div className="p-3.5 rounded-2xl bg-[#F7F7F7] space-y-1.5 text-xs">
                        {q.menu.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <span className="font-medium text-[#202124]">{item.name}</span>
                            <span className="text-gray-500">{item.category}</span>
                          </div>
                        ))}
                        <p className="pt-2 border-t border-gray-200 text-[11px] text-gray-600">
                          Dietary Split: {q.vegetarian_count} Vegetarian · {q.jain_count} Jain
                        </p>
                      </div>
                      {q.selected_services.length > 0 && (
                        <p className="text-xs text-gray-700">
                          <strong>Selected Additional Services:</strong>{" "}
                          {q.selected_services.join(", ")}
                        </p>
                      )}
                      <p className="text-xs text-gray-600 bg-[#FFF4EC] p-3 rounded-xl">
                        <strong>Vendor Note (Demo):</strong> {q.vendor_notes}
                      </p>
                    </div>

                    {/* Cost Breakdown */}
                    <div className="lg:col-span-6 space-y-2">
                      <h3 className="text-xs font-bold text-gray-500 uppercase">Price Breakdown</h3>
                      <div className="p-4 rounded-2xl border border-gray-200 space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span>
                            Food Subtotal ({q.quantity} × {formatINR(q.price_per_plate)})
                          </span>
                          <strong>{formatINR(q.food_subtotal)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Delivery Charges</span>
                          <strong>
                            {q.delivery_charges === 0 ? "Free" : formatINR(q.delivery_charges)}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Additional Services</span>
                          <strong>{formatINR(q.additional_service_charges)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Applicable Taxes (5% GST est.)</span>
                          <strong>{formatINR(q.taxes)}</strong>
                        </div>
                        <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold text-[#202124]">
                          <span>Total Estimated Amount</span>
                          <span className="text-[#FC8019]">{formatINR(q.total_amount)}</span>
                        </div>
                        <div className="flex justify-between text-[11px] text-gray-600 pt-1">
                          <span>30% Advance: {formatINR(q.advance_payment)}</span>
                          <span>70% Balance: {formatINR(q.balance_payment)}</span>
                        </div>
                      </div>
                      <p className="text-[11px] text-gray-500">
                        <strong>Terms:</strong> {q.terms}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100">
                    <div className="flex flex-wrap gap-2">
                      {q.status === "sent" && (
                        <button
                          type="button"
                          onClick={() =>
                            updateQuotation(
                              q.id,
                              { action: "simulate_vendor_response" },
                              "Simulated vendor response received!"
                            )
                          }
                          className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Simulate Vendor Quote Response
                        </button>
                      )}
                      {(q.status === "received" || q.status === "under_review") && (
                        <>
                          <button
                            type="button"
                            onClick={() => setCheckoutQuote(q)}
                            className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            Accept &amp; Proceed to Booking
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuotation(
                                q.id,
                                {
                                  status: "under_review",
                                  vendor_notes:
                                    "Organiser requested minor menu/price adjustments (Demo).",
                                },
                                "Marked as Under Review — change request noted"
                              )
                            }
                            className="px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-700"
                          >
                            Request Changes
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuotation(q.id, { status: "rejected" }, "Quotation rejected")
                            }
                            className="px-4 py-2.5 rounded-xl border border-red-200 hover:bg-red-50 text-xs font-semibold text-red-600 inline-flex items-center gap-1"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Reject
                          </button>
                        </>
                      )}
                      {q.status === "accepted" && (
                        <Link
                          href="/bookings"
                          className="px-4 py-2 rounded-xl bg-emerald-50 text-[#1BA672] text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Accepted — View Booking &amp; Tracking →
                        </Link>
                      )}
                    </div>

                    <Link
                      href="/services"
                      className="text-xs font-semibold text-[#FC8019] hover:underline"
                    >
                      + Add Serving Staff / Buffet Services
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          /* Food Tasting Requests Tab */
          <div className="space-y-4">
            {tastings.length === 0 ? (
              <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
                <Utensils className="w-8 h-8 text-gray-400 mx-auto" />
                <h2 className="text-lg font-bold text-[#202124]">No food tasting requests yet</h2>
                <p className="text-xs text-gray-600">
                  Visit any Event-Ready Partner profile to schedule an optional food tasting session.
                </p>
                <Link
                  href="/vendors"
                  className="inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
                >
                  Browse Vendors
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {tastings.map((t) => (
                  <div
                    key={t.id}
                    className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FFF4EC] text-[#FC8019] capitalize">
                          {t.status.replace("_", " ")}
                        </span>
                        <h3 className="font-bold text-base text-[#202124] mt-2">{t.vendor_name}</h3>
                        <p className="text-xs text-gray-500">Event: {t.event_name}</p>
                      </div>
                      <span className="text-xs font-bold text-[#202124]">
                        {t.sample_charge > 0 ? formatINR(t.sample_charge) : "Complimentary"}
                      </span>
                    </div>
                    <p className="text-xs text-gray-700">
                      <Clock className="w-3.5 h-3.5 inline mr-1 text-[#FC8019]" />
                      Preferred: {formatIndianDate(t.preferred_date)} at {t.preferred_time}
                    </p>
                    <p className="text-xs text-gray-600">
                      <strong>Sample dishes:</strong> {t.sample_dishes.join(", ")}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                      {t.status === "awaiting_confirmation" && (
                        <button
                          type="button"
                          onClick={() => updateTastingStatus(t.id, "confirmed")}
                          className="px-3 py-1.5 rounded-lg bg-[#1BA672] text-white text-xs font-semibold"
                        >
                          Simulate Vendor Confirm
                        </button>
                      )}
                      {t.status === "confirmed" && (
                        <button
                          type="button"
                          onClick={() => updateTastingStatus(t.id, "completed")}
                          className="px-3 py-1.5 rounded-lg bg-[#FC8019] text-white text-xs font-semibold"
                        >
                          Mark Tasting Completed
                        </button>
                      )}
                      {t.status !== "cancelled" && t.status !== "completed" && (
                        <button
                          type="button"
                          onClick={() => updateTastingStatus(t.id, "cancelled")}
                          className="px-3 py-1.5 rounded-lg border border-gray-300 text-xs font-semibold text-gray-600"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* New Quotation Modal */}
      <QuotationModal
        open={Boolean(newQuoteVendor)}
        vendor={newQuoteVendor}
        events={events}
        services={services}
        onClose={() => setNewQuoteVendor(null)}
        onSuccess={loadAll}
      />

      {/* Bulk Booking & Simulated Checkout Dialog */}
      <dialog
        ref={checkoutRef}
        aria-labelledby="checkout-title"
        onCancel={(e) => {
          e.preventDefault();
          setCheckoutQuote(null);
        }}
        className="w-full max-w-xl bg-white rounded-2xl"
      >
        {checkoutQuote && (
          <form onSubmit={confirmBooking} className="p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-gray-100 pb-3">
              <div>
                <h1 id="checkout-title" className="text-lg font-bold text-[#202124]">
                  Confirm Bulk Food Booking
                </h1>
                <p className="text-xs text-gray-500">
                  {checkoutQuote.event_name} · {checkoutQuote.vendor_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutQuote(null)}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </button>
            </div>

            {/* Summary */}
            <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2 text-xs">
              <div className="flex justify-between">
                <span>Confirmed Attendees</span>
                <strong>
                  {checkoutQuote.quantity} pax (Veg: {checkoutQuote.vegetarian_count}, Jain:{" "}
                  {checkoutQuote.jain_count})
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Food Subtotal ({formatINR(checkoutQuote.price_per_plate)}/plate)</span>
                <strong>{formatINR(checkoutQuote.food_subtotal)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Delivery &amp; Optional Services</span>
                <strong>
                  {formatINR(
                    checkoutQuote.delivery_charges + checkoutQuote.additional_service_charges
                  )}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Taxes (5% est.)</span>
                <strong>{formatINR(checkoutQuote.taxes)}</strong>
              </div>
              <div className="flex justify-between pt-2 border-t border-gray-200 text-sm font-bold text-[#202124]">
                <span>Final Booking Total</span>
                <span className="text-[#FC8019]">{formatINR(checkoutQuote.total_amount)}</span>
              </div>
            </div>

            {/* Payment Method */}
            <fieldset className="space-y-2">
              <legend className="text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-[#FC8019]" />
                Select Demo Payment Method
              </legend>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {[
                  { id: "upi", label: "UPI (College / Organiser)" },
                  { id: "card", label: "Credit / Debit Card" },
                  { id: "netbanking", label: "Net Banking" },
                  { id: "pay_on_terms", label: "Pay on Agreed Terms (30/70)" },
                ].map((pm) => (
                  <label
                    key={pm.id}
                    className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer ${
                      paymentMethod === pm.id
                        ? "border-[#FC8019] bg-[#FFF4EC] font-semibold"
                        : "border-gray-200"
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      value={pm.id}
                      checked={paymentMethod === pm.id}
                      onChange={() => setPaymentMethod(pm.id as typeof paymentMethod)}
                      className="accent-[#FC8019]"
                    />
                    {pm.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>
                <strong>Simulated Payment Notice:</strong> No real payment gateway is charged. Confirming
                creates a persistent prototype booking reference and initiates simulated tracking.
              </span>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCheckoutQuote(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={bookingBusy}
                className="px-5 py-2.5 rounded-xl bg-[#1BA672] hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ShieldCheck className="w-4 h-4" />
                {bookingBusy
                  ? "Confirming..."
                  : `Confirm Booking (${formatINR(checkoutQuote.total_amount)})`}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </AppShell>
  );
}
