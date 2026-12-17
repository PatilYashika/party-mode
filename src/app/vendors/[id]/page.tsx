"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  FileText,
  GitCompareArrows,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Truck,
  Users,
  Utensils,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { QuotationModal } from "@/components/QuotationModal";
import { formatINR, formatIndianDate } from "@/lib/format";
import type { EventServiceItem, PartyEvent, Review, Vendor } from "@/lib/types";

export default function VendorDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, compareIds, toggleCompare, addToast } = useApp();

  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [quoteOpen, setQuoteOpen] = useState(false);
  const [tastingOpen, setTastingOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);

  // Tasting form
  const tastingRef = useRef<HTMLDialogElement>(null);
  const contactRef = useRef<HTMLDialogElement>(null);
  const [tastingEventId, setTastingEventId] = useState("");
  const [tastingDate, setTastingDate] = useState("2026-12-20");
  const [tastingTime, setTastingTime] = useState("16:00");
  const [tastingDishes, setTastingDishes] = useState<string[]>([]);
  const [tastingNotes, setTastingNotes] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`/api/vendors/${id}`, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)),
      user ? fetch("/api/events", { cache: "no-store" }).then((r) => r.json()) : Promise.resolve({ events: [] }),
      fetch("/api/services", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([vData, eData, sData]) => {
        if (vData?.vendor) {
          setVendor(vData.vendor);
          setReviews(vData.reviews || []);
          const firstMenu = vData.vendor.packages?.[0]?.menu_items?.slice(0, 3) || [];
          setTastingDishes(firstMenu);
        }
        const evList: PartyEvent[] = eData.events || [];
        setEvents(evList);
        if (evList.length > 0) setTastingEventId(evList[0].id);
        setServices(sData.services || []);
      })
      .finally(() => setLoading(false));
  }, [id, user]);

  useEffect(() => {
    if (tastingRef.current) {
      if (tastingOpen && !tastingRef.current.open) tastingRef.current.showModal();
      else if (!tastingOpen && tastingRef.current.open) tastingRef.current.close();
    }
  }, [tastingOpen]);

  useEffect(() => {
    if (contactRef.current) {
      if (contactOpen && !contactRef.current.open) contactRef.current.showModal();
      else if (!contactOpen && contactRef.current.open) contactRef.current.close();
    }
  }, [contactOpen]);

  async function handleShortlist() {
    if (!vendor) return;
    const res = await fetch("/api/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: events[0]?.id, vendorId: vendor.id }),
    });
    if (res.ok) addToast("Added to shortlisted vendors", "success");
    else addToast("Please create an event first", "error");
  }

  async function submitTasting(e: React.FormEvent) {
    e.preventDefault();
    if (!vendor) return;
    const res = await fetch("/api/tastings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: tastingEventId,
        vendor_id: vendor.id,
        sample_dishes: tastingDishes,
        preferred_date: tastingDate,
        preferred_time: tastingTime,
        notes: tastingNotes,
      }),
    });
    if (res.ok) {
      addToast("Food tasting request submitted!", "success");
      setTastingOpen(false);
    } else {
      const err = (await res.json()) as { error?: string };
      addToast(err.error || "Failed to request tasting", "error");
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="p-8 text-center text-sm text-gray-500">Loading vendor profile...</div>
      </AppShell>
    );
  }

  if (!vendor) {
    return (
      <AppShell>
        <div className="bg-white rounded-2xl p-8 text-center">
          <h1 className="text-lg font-bold text-[#202124]">Vendor not found</h1>
          <Link href="/vendors" className="mt-3 inline-block text-sm font-semibold text-[#FC8019]">
            ← Back to Vendor Discovery
          </Link>
        </div>
      </AppShell>
    );
  }

  const isCompared = compareIds.includes(vendor.id);
  const allMenuOptions = Array.from(
    new Set((vendor.packages || []).flatMap((p) => p.menu_items))
  );

  return (
    <AppShell>
      <div className="space-y-6">
        <Link
          href="/vendors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#FC8019]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Discover Vendors
        </Link>

        {/* 1. Overview Hero */}
        <section className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 h-64 lg:h-auto relative">
              <img
                src={vendor.image_url}
                alt={vendor.business_name}
                className="w-full h-full object-cover"
              />
              <span className="absolute top-4 left-4 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-[#202124] flex items-center gap-1 shadow">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                {vendor.rating} ({vendor.review_count} reviews)
              </span>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 space-y-5">
              <div>
                <div className="flex flex-wrap gap-2 mb-2">
                  {vendor.event_ready_status && (
                    <span className="px-2.5 py-1 rounded-full bg-[#1BA672] text-white text-[11px] font-semibold">
                      Event-Ready Partner
                    </span>
                  )}
                  {vendor.capacity_verified && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1BA672] text-[11px] font-semibold border border-emerald-200">
                      Capacity Information Provided
                    </span>
                  )}
                  {vendor.dietary_confirmed && (
                    <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1BA672] text-[11px] font-semibold border border-emerald-200">
                      Dietary Options Confirmed
                    </span>
                  )}
                  {vendor.additional_services_available && (
                    <span className="px-2.5 py-1 rounded-full bg-[#FFF4EC] text-[#FC8019] text-[11px] font-semibold border border-orange-200">
                      Additional Services Available
                    </span>
                  )}
                </div>

                <h1 className="font-heading text-2xl font-bold text-[#202124]">
                  {vendor.business_name}
                </h1>
                <p className="text-sm text-gray-600 mt-1">{vendor.tagline}</p>
                <p className="text-xs text-gray-500 mt-2 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                  {vendor.location} · {vendor.cuisines.join(", ")}
                </p>
              </div>

              {/* Quick Stats: Price per plate, Capacity, Delivery, Availability */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FFF4EC]">
                  <span className="text-gray-600 block">Price per Plate</span>
                  <strong className="text-sm text-[#FC8019]">
                    {formatINR(vendor.price_per_plate_min)}–{formatINR(vendor.price_per_plate_max)}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F7]">
                  <span className="text-gray-600 block">Bulk Capacity</span>
                  <strong className="text-sm text-[#202124]">
                    {vendor.minimum_order}–{vendor.maximum_capacity} pax
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F7]">
                  <span className="text-gray-600 block">Prep &amp; Advance</span>
                  <strong className="text-sm text-[#202124]">
                    {vendor.advance_booking_days}d · {vendor.preparation_time_hours}h prep
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-[#F7F7F7]">
                  <span className="text-gray-600 block">Availability</span>
                  <strong className="text-sm text-[#1BA672] capitalize">
                    {vendor.availability_status} (Demo)
                  </strong>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setQuoteOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <FileText className="w-4 h-4" />
                  Request Quotation
                </button>
                <button
                  type="button"
                  onClick={handleShortlist}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-[#202124] inline-flex items-center gap-1.5"
                >
                  <Bookmark className="w-4 h-4 text-[#FC8019]" />
                  Add to Shortlist
                </button>
                <button
                  type="button"
                  onClick={() => toggleCompare(vendor.id)}
                  className={`px-4 py-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ${
                    isCompared
                      ? "border-[#1BA672] bg-emerald-50 text-[#1BA672]"
                      : "border-gray-300 hover:bg-gray-50 text-[#202124]"
                  }`}
                >
                  <GitCompareArrows className="w-4 h-4" />
                  {isCompared ? "Added to Compare" : "Compare Vendor"}
                </button>
                {vendor.food_tasting_available && (
                  <button
                    type="button"
                    onClick={() => setTastingOpen(true)}
                    className="px-4 py-2.5 rounded-xl bg-[#FFF4EC] border border-orange-200 text-[#FC8019] hover:bg-orange-100 text-xs font-semibold"
                  >
                    Request Food Tasting
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setContactOpen(true)}
                  className="px-4 py-2.5 rounded-xl border border-gray-300 hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5"
                >
                  <Phone className="w-4 h-4" />
                  Contact Vendor
                </button>
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* 2. About the Vendor */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#202124]">About the Vendor</h2>
              <p className="text-sm text-gray-700 leading-relaxed">{vendor.description}</p>
              <p className="text-xs text-gray-500 bg-[#F7F7F7] p-3 rounded-xl flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1BA672] shrink-0 mt-0.5" />
                <span>
                  {vendor.verification_note} Badges reflect recorded prototype details and do not imply
                  external government hygiene certification.
                </span>
              </p>
            </section>

            {/* 3. Menu and Packages */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#202124] flex items-center gap-2">
                <Utensils className="w-5 h-5 text-[#FC8019]" />
                Event Menu &amp; Packages
              </h2>
              {!vendor.packages?.length ? (
                <p className="text-sm text-gray-500">
                  Standard discovery menu items only — request a custom quotation for bulk packages.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {vendor.packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      className="rounded-2xl border border-gray-200 p-4 bg-[#F7F7F7]/60 flex flex-col justify-between space-y-3"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-sm text-[#202124]">{pkg.package_name}</h3>
                          <span className="font-bold text-sm text-[#FC8019]">
                            {formatINR(pkg.price_per_person)}/plate
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">{pkg.description}</p>
                        <ul className="mt-3 space-y-1 text-xs text-gray-700">
                          {pkg.menu_items.map((item) => (
                            <li key={item} className="flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1BA672] shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-500">
                        <span>Min {pkg.minimum_quantity} plates</span>
                        <span>{pkg.dietary_options.join(" · ")}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 11. Event Photographs */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#202124]">Event Food Photographs</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {(vendor.gallery_urls.length > 0 ? vendor.gallery_urls : [vendor.image_url]).map(
                  (url, i) => (
                    <img
                      key={i}
                      src={url}
                      alt={`${vendor.business_name} dish sample ${i + 1}`}
                      className="rounded-xl h-36 w-full object-cover border border-gray-200"
                    />
                  )
                )}
              </div>
            </section>

            {/* 8. Customer Reviews */}
            <section className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#202124]">
                College Organiser Reviews ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="text-xs text-gray-500">
                  No student organiser reviews yet. Reviews appear automatically after an order is
                  marked delivered and reviewed.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-[#202124]">{rev.user_name}</p>
                          <p className="text-[11px] text-gray-500">
                            {rev.college} · {rev.event_name} · {formatIndianDate(rev.created_at)}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-white text-xs font-bold flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {rev.overall_rating}
                        </span>
                      </div>
                      <p className="text-xs text-gray-700">{rev.feedback}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {rev.tags.map((t) => (
                          <span
                            key={t}
                            className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-gray-200 text-gray-700"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar: Capacity, Dietary, Delivery, Additional Services, Availability */}
          <div className="lg:col-span-4 space-y-5">
            <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#202124] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#FC8019]" />
                Bulk-Order Capacity &amp; Delivery
              </h2>
              <div className="space-y-2">
                <p className="flex justify-between">
                  <span className="text-gray-500">Minimum Bulk Order</span>
                  <strong>{vendor.minimum_order} plates</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-gray-500">Maximum Stated Capacity</span>
                  <strong>{vendor.maximum_capacity} plates</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-gray-500">Delivery Radius</span>
                  <strong>
                    {vendor.delivery_radius_km} km ({vendor.delivery_distance_km} km away)
                  </strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-gray-500">Advance Booking Window</span>
                  <strong>{vendor.advance_booking_days} days</strong>
                </p>
                <p className="flex justify-between">
                  <span className="text-gray-500">Prep Lead Time</span>
                  <strong>{vendor.preparation_time_hours} hours</strong>
                </p>
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#202124]">Dietary Options</h2>
              <div className="flex flex-wrap gap-1.5">
                {vendor.dietary_options.map((d) => (
                  <span
                    key={d}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#1BA672] font-semibold"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 text-xs">
              <h2 className="text-base font-bold text-[#202124] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#FC8019]" />
                Additional Services &amp; Tasting
              </h2>
              <ul className="space-y-2">
                <li className="flex justify-between">
                  <span>Buffet Setup</span>
                  <strong className={vendor.buffet_setup_available ? "text-[#1BA672]" : "text-gray-400"}>
                    {vendor.buffet_setup_available ? "Available" : "Not listed"}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Serving Staff</span>
                  <strong className={vendor.serving_staff_available ? "text-[#1BA672]" : "text-gray-400"}>
                    {vendor.serving_staff_available ? "Available" : "Not listed"}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Disposable Plates &amp; Cutlery</span>
                  <strong
                    className={
                      vendor.disposable_cutlery_available ? "text-[#1BA672]" : "text-gray-400"
                    }
                  >
                    {vendor.disposable_cutlery_available ? "Available" : "Not listed"}
                  </strong>
                </li>
                <li className="flex justify-between">
                  <span>Food Tasting</span>
                  <strong className={vendor.food_tasting_available ? "text-[#1BA672]" : "text-gray-400"}>
                    {vendor.food_tasting_available
                      ? vendor.tasting_charge > 0
                        ? `Available (${formatINR(vendor.tasting_charge)})`
                        : "Available (Complimentary)"
                      : "Not offered"}
                  </strong>
                </li>
              </ul>
            </section>

            <section className="bg-[#FFF4EC] rounded-2xl border border-orange-200 p-5 space-y-2 text-xs">
              <h2 className="text-sm font-bold text-[#202124] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#FC8019]" />
                Availability Notice
              </h2>
              <p className="text-gray-700">
                Status: <strong className="capitalize">{vendor.availability_status}</strong> (Demo
                indicator). Final date slot and menu prices are locked upon quotation acceptance.
              </p>
            </section>
          </div>
        </div>
      </div>

      {/* Quotation Modal */}
      <QuotationModal
        open={quoteOpen}
        vendor={vendor}
        events={events}
        services={services}
        onClose={() => setQuoteOpen(false)}
        onSuccess={() => router.push("/quotations")}
      />

      {/* Food Tasting Modal */}
      <dialog
        ref={tastingRef}
        aria-labelledby="tasting-title"
        onCancel={(e) => {
          e.preventDefault();
          setTastingOpen(false);
        }}
        className="w-full max-w-lg bg-white rounded-2xl"
      >
        <form onSubmit={submitTasting} className="p-6 space-y-4">
          <div className="flex items-start justify-between border-b border-gray-100 pb-3">
            <div>
              <h1 id="tasting-title" className="text-lg font-bold text-[#202124]">
                Request Optional Food Tasting
              </h1>
              <p className="text-xs text-gray-500">
                {vendor.business_name} ·{" "}
                {vendor.tasting_charge > 0
                  ? `Sample Charge: ${formatINR(vendor.tasting_charge)} (configurable demo fee)`
                  : "Complimentary sample tasting (Demo)"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTastingOpen(false)}
              className="text-gray-400 hover:text-gray-700"
            >
              ✕
            </button>
          </div>

          {events.length === 0 ? (
            <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
              Please create an event first to schedule a tasting.
            </p>
          ) : (
            <>
              <div>
                <label htmlFor="tst-evt" className="block text-xs font-semibold text-gray-700 mb-1">
                  Event
                </label>
                <select
                  id="tst-evt"
                  value={tastingEventId}
                  onChange={(e) => setTastingEventId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.event_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tst-date" className="block text-xs font-semibold text-gray-700 mb-1">
                    Preferred date
                  </label>
                  <input
                    id="tst-date"
                    type="date"
                    required
                    value={tastingDate}
                    onChange={(e) => setTastingDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="tst-time" className="block text-xs font-semibold text-gray-700 mb-1">
                    Preferred time
                  </label>
                  <input
                    id="tst-time"
                    type="time"
                    required
                    value={tastingTime}
                    onChange={(e) => setTastingTime(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-700 mb-1">Select sample dishes</p>
                <div className="flex flex-wrap gap-2">
                  {allMenuOptions.map((dish) => {
                    const checked = tastingDishes.includes(dish);
                    return (
                      <label
                        key={dish}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                          checked
                            ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019] font-semibold"
                            : "border-gray-200 text-gray-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setTastingDishes((prev) =>
                              prev.includes(dish) ? prev.filter((x) => x !== dish) : [...prev, dish]
                            )
                          }
                        />
                        {dish}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <label htmlFor="tst-notes" className="block text-xs font-semibold text-gray-700 mb-1">
                  Notes (optional)
                </label>
                <input
                  id="tst-notes"
                  type="text"
                  value={tastingNotes}
                  onChange={(e) => setTastingNotes(e.target.value)}
                  placeholder="e.g. 2 committee members visiting, include Jain sample"
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm"
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setTastingOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={events.length === 0 || tastingDishes.length === 0}
              className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold disabled:opacity-50"
            >
              Submit Tasting Request
            </button>
          </div>
        </form>
      </dialog>

      {/* Contact Vendor Modal */}
      <dialog
        ref={contactRef}
        aria-labelledby="contact-title"
        onCancel={(e) => {
          e.preventDefault();
          setContactOpen(false);
        }}
        className="w-full max-w-md bg-white rounded-2xl"
      >
        <div className="p-6 space-y-3">
          <h1 id="contact-title" className="text-lg font-bold text-[#202124]">
            Demo Vendor Contact Details
          </h1>
          <p className="text-xs text-gray-600">
            This is a fictional prototype business contact for demonstration purposes.
          </p>
          <div className="p-4 rounded-xl bg-[#F7F7F7] space-y-1.5 text-sm">
            <p>
              <strong>Contact Person:</strong> {vendor.contact_person}
            </p>
            <p>
              <strong>Phone:</strong> {vendor.contact_phone}
            </p>
            <p>
              <strong>Location:</strong> {vendor.location}, {vendor.city}
            </p>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setContactOpen(false)}
              className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}
