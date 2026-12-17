"use client";

import React, { useEffect, useRef, useState } from "react";
import type { EventServiceItem, PartyEvent, Vendor } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { useApp } from "./AppProvider";

interface QuotationModalProps {
  open: boolean;
  vendor: Vendor | null;
  events: PartyEvent[];
  services: EventServiceItem[];
  defaultEventId?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export function QuotationModal({
  open,
  vendor,
  events,
  services,
  defaultEventId,
  onClose,
  onSuccess,
}: QuotationModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { addToast } = useApp();

  const [eventId, setEventId] = useState("");
  const [attendees, setAttendees] = useState(250);
  const [jainCount, setJainCount] = useState(30);
  const [vegCount, setVegCount] = useState(250);
  const [budgetPP, setBudgetPP] = useState(120);
  const [deliveryTime, setDeliveryTime] = useState("13:00");
  const [venue, setVenue] = useState("");
  const [requiredMenu, setRequiredMenu] = useState(
    "Vegetable Pulao, Paneer Butter Masala, Tawa Roti (2 pcs), Salad, Gulab Jamun, Separate Jain Batch"
  );
  const [selectedServices, setSelectedServices] = useState<string[]>([
    "Full Buffet Setup & Chafing Dishes",
  ]);
  const [instructions, setInstructions] = useState("");
  const [simulateInstant, setSimulateInstant] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    queueMicrotask(() => {
      const chosen =
        events.find((e) => e.id === (defaultEventId || eventId)) || events[0];
      if (chosen) {
        setEventId(chosen.id);
        setAttendees(chosen.attendee_count);
        setJainCount(chosen.jain_count);
        setVegCount(chosen.vegetarian_count);
        setBudgetPP(chosen.budget_per_person);
        setDeliveryTime(chosen.serving_time || "13:00");
        setVenue(`${chosen.venue}, ${chosen.college_name}`);
      }
    });
  }, [events, defaultEventId, open]);

  function handleEventChange(nextId: string) {
    setEventId(nextId);
    const chosen = events.find((e) => e.id === nextId);
    if (chosen) {
      setAttendees(chosen.attendee_count);
      setJainCount(chosen.jain_count);
      setVegCount(chosen.vegetarian_count);
      setBudgetPP(chosen.budget_per_person);
      setDeliveryTime(chosen.serving_time || "13:00");
      setVenue(`${chosen.venue}, ${chosen.college_name}`);
    }
  }

  function toggleService(name: string) {
    setSelectedServices((prev) =>
      prev.includes(name) ? prev.filter((s) => s !== name) : [...prev, name]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!vendor || !eventId) return;
    setSubmitting(true);
    try {
      const menu = requiredMenu
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, category: "Requested Item" }));

      const res = await fetch("/api/quotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id: eventId,
          vendor_id: vendor.id,
          quantity: attendees,
          vegetarian_count: vegCount,
          jain_count: jainCount,
          budget_per_person: budgetPP,
          delivery_time: deliveryTime,
          venue,
          menu,
          selected_services: selectedServices,
          special_instructions: instructions,
          simulate_instant_quote: simulateInstant,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        addToast(data.error || "Failed to request quotation", "error");
        return;
      }
      addToast(
        simulateInstant
          ? "Simulated vendor quotation received!"
          : "Quotation request submitted",
        "success"
      );
      onClose();
      onSuccess?.();
    } finally {
      setSubmitting(false);
    }
  }

  if (!vendor) return null;

  return (
    <dialog
      ref={ref}
      aria-labelledby="quote-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="w-full max-w-2xl bg-white rounded-2xl"
    >
      <form onSubmit={handleSubmit} className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 pb-3">
          <div>
            <h1 id="quote-modal-title" className="text-lg font-bold text-[#202124]">
              Request Custom Quotation
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Vendor: <span className="font-semibold text-[#FC8019]">{vendor.business_name}</span> · Starting {formatINR(vendor.price_per_plate_min)}/plate
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 px-2 py-1"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>

        {events.length === 0 ? (
          <p className="text-sm text-amber-700 bg-amber-50 p-3 rounded-xl">
            Please create an event first so your quotation links to an event schedule and venue.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="qt-event" className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Event
                </label>
                <select
                  id="qt-event"
                  value={eventId}
                  onChange={(e) => handleEventChange(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  required
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.event_name} ({ev.event_date})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="qt-time" className="block text-xs font-semibold text-gray-700 mb-1">
                  Delivery / Serving Time
                </label>
                <input
                  id="qt-time"
                  type="time"
                  value={deliveryTime}
                  onChange={(e) => setDeliveryTime(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label htmlFor="qt-qty" className="block text-xs font-semibold text-gray-700 mb-1">
                  Attendees
                </label>
                <input
                  id="qt-qty"
                  type="number"
                  min={10}
                  value={attendees}
                  onChange={(e) => setAttendees(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  required
                />
              </div>
              <div>
                <label htmlFor="qt-veg" className="block text-xs font-semibold text-gray-700 mb-1">
                  Veg Count
                </label>
                <input
                  id="qt-veg"
                  type="number"
                  min={0}
                  max={attendees}
                  value={vegCount}
                  onChange={(e) => setVegCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qt-jain" className="block text-xs font-semibold text-gray-700 mb-1">
                  Jain Count
                </label>
                <input
                  id="qt-jain"
                  type="number"
                  min={0}
                  max={attendees}
                  value={jainCount}
                  onChange={(e) => setJainCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="qt-bpp" className="block text-xs font-semibold text-gray-700 mb-1">
                  Budget / Plate (₹)
                </label>
                <input
                  id="qt-bpp"
                  type="number"
                  min={50}
                  value={budgetPP}
                  onChange={(e) => setBudgetPP(Number(e.target.value))}
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="qt-venue" className="block text-xs font-semibold text-gray-700 mb-1">
                Campus Venue
              </label>
              <input
                id="qt-venue"
                type="text"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
                required
              />
            </div>

            <div>
              <label htmlFor="qt-menu" className="block text-xs font-semibold text-gray-700 mb-1">
                Required Menu Items (comma-separated)
              </label>
              <textarea
                id="qt-menu"
                rows={2}
                value={requiredMenu}
                onChange={(e) => setRequiredMenu(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <p className="text-xs font-semibold text-gray-700 mb-1.5">Optional Event Services</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                {services.map((srv) => (
                  <label
                    key={srv.id}
                    className="flex items-center gap-2 text-xs p-2 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={selectedServices.includes(srv.service_name)}
                      onChange={() => toggleService(srv.service_name)}
                      className="accent-[#FC8019]"
                    />
                    <span className="flex-1 font-medium text-[#202124]">{srv.service_name}</span>
                    <span className="text-gray-500">{formatINR(srv.estimated_price)}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="qt-notes" className="block text-xs font-semibold text-gray-700 mb-1">
                Special Instructions
              </label>
              <input
                id="qt-notes"
                type="text"
                placeholder="e.g. Separate labelled Jain serving counter"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FFF4EC] border border-orange-200 text-xs text-[#202124] cursor-pointer">
              <input
                type="checkbox"
                checked={simulateInstant}
                onChange={(e) => setSimulateInstant(e.target.checked)}
                className="accent-[#FC8019]"
              />
              <span>
                <strong>Demo Simulation:</strong> Generate an immediate simulated vendor quotation response so you can review &amp; book right away.
              </span>
            </label>
          </>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || events.length === 0}
            className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] disabled:opacity-50 text-white text-sm font-semibold"
          >
            {submitting ? "Submitting..." : "Submit Quotation Request"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
