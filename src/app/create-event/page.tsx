"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  LocateFixed,
  MapPin,
  Save,
  Sparkles,
  Store,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR } from "@/lib/format";
import {
  CAMPUS_LOCATIONS,
  MUMBAI_LOCALITY_SUGGESTIONS,
  findNearestCampusPreset,
} from "@/lib/locations";
import type { PartyEvent } from "@/lib/types";

const STEPS = [
  "Event Details",
  "Event Location",
  "Attendee Info",
  "Budget",
  "Food Preferences",
  "Additional Req.",
  "Review & Submit",
];

const CATEGORIES = [
  "College festival",
  "Cultural event",
  "Technical festival",
  "Hackathon",
  "Workshop",
  "Seminar",
  "Sports event",
  "Placement drive",
  "Farewell",
  "Department gathering",
  "Other",
];

const CUISINES = [
  "North Indian",
  "South Indian",
  "Chinese",
  "Continental",
  "Italian",
  "Street food",
  "Multi-cuisine",
  "Maharashtrian",
  "Other",
];

const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Evening snacks", "High tea"];
const DIETARY_OPTS = ["Pure vegetarian", "Jain food", "Vegan", "Other special requirements"];
const ADDITIONAL_OPTS = [
  "Food delivery only",
  "Buffet setup",
  "Serving staff",
  "Disposable plates and cutlery",
  "Food counters",
  "Food tasting",
  "Customised menu",
  "Special packaging",
];

function CreateEventWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("editId");
  const { user, addToast } = useApp();

  const [step, setStep] = useState(0);
  const [calcMode, setCalcMode] = useState<"from_per_person" | "from_total">("from_per_person");
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationHint, setLocationHint] = useState("");
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    event_name: "",
    event_category: "Cultural event",
    event_date: "2026-12-24",
    meal_time: "Lunch",
    start_time: "10:00",
    serving_time: "13:00",
    college_name:
      user?.college ||
      "NMIMS's Mukesh Patel School of Technology Management and Engineering",
    venue: "Main Auditorium & JVPD Quadrangle",
    address: "Bhakti Vedanta Swami Marg, JVPD Scheme, Vile Parle West",
    city: "Mumbai",
    state: "Maharashtra",
    pin_code: "400056",
    map_location: "19.1075° N, 72.8373° E · NMIMS MPSTME, Vile Parle West",
    attendee_count: 250,
    min_attendees: 230,
    max_attendees: 265,
    vegetarian_count: 250,
    jain_count: 30,
    other_dietary: "",
    total_budget: 30000,
    budget_per_person: 120,
    cuisines: ["North Indian", "Multi-cuisine"] as string[],
    meal_types: ["Lunch"] as string[],
    dietary_preferences: ["Pure vegetarian", "Jain food"] as string[],
    custom_food_preferences: "",
    additional_requirements: [
      "Buffet setup",
      "Serving staff",
      "Disposable plates and cutlery",
    ] as string[],
    special_instructions: "",
  });

  useEffect(() => {
    if (!editId) return;
    fetch(`/api/events/${editId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { event?: PartyEvent } | null) => {
        if (!d?.event) return;
        const ev = d.event;
        setForm({
          event_name: ev.event_name,
          event_category: ev.event_category,
          event_date: ev.event_date,
          meal_time: ev.meal_time,
          start_time: ev.start_time,
          serving_time: ev.serving_time,
          college_name: ev.college_name,
          venue: ev.venue,
          address: ev.address,
          city: ev.city,
          state: ev.state,
          pin_code: ev.pin_code,
          map_location: ev.map_location,
          attendee_count: ev.attendee_count,
          min_attendees: ev.min_attendees,
          max_attendees: ev.max_attendees,
          vegetarian_count: ev.vegetarian_count,
          jain_count: ev.jain_count,
          other_dietary: ev.other_dietary,
          total_budget: ev.total_budget,
          budget_per_person: ev.budget_per_person,
          cuisines: ev.cuisines,
          meal_types: ev.meal_types,
          dietary_preferences: ev.dietary_preferences,
          custom_food_preferences: ev.custom_food_preferences,
          additional_requirements: ev.additional_requirements,
          special_instructions: ev.special_instructions,
        });
      });
  }, [editId]);

  function fillCulturalFestDemo() {
    setForm((prev) => ({
      ...prev,
      event_name: "Adappt",
      event_category: "Cultural event",
      event_date: "2026-12-26",
      meal_time: "Lunch",
      start_time: "10:00",
      serving_time: "13:00",
      attendee_count: 250,
      min_attendees: 235,
      max_attendees: 265,
      vegetarian_count: 250,
      jain_count: 30,
      total_budget: 30000,
      budget_per_person: 120,
      cuisines: ["North Indian", "Multi-cuisine"],
      meal_types: ["Lunch"],
      dietary_preferences: ["Pure vegetarian", "Jain food"],
      additional_requirements: [
        "Buffet setup",
        "Serving staff",
        "Disposable plates and cutlery",
      ],
      special_instructions: "Keep 30 Jain meals in separate labelled thermal containers.",
    }));
    addToast("Loaded Adappt (250 pax · ₹30,000) values", "info");
  }

  function detectCurrentLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      addToast("Browser geolocation is not supported on this device", "error");
      return;
    }
    setLocating(true);
    setLocationHint("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestCampusPreset(latitude, longitude);
        setForm((p) => ({
          ...p,
          college_name: nearest.college_name,
          venue: nearest.venue,
          address: nearest.address,
          city: nearest.city,
          state: nearest.state,
          pin_code: nearest.pin_code,
          map_location: `${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E · Live GPS (Nearest: ${nearest.label})`,
        }));
        setLocationHint(
          `Detected GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) and matched nearest campus suggestion: ${nearest.label}.`
        );
        addToast("Location detected via browser geolocation", "success");
        setLocating(false);
      },
      (err) => {
        setLocationHint(
          err.code === 1
            ? "Location permission denied. Select a campus suggestion below or enter address manually."
            : "Could not read GPS location. Select a campus suggestion below."
        );
        addToast("Could not access browser location", "error");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  }

  function updateBudget(nextAttendees: number, nextPP: number, nextTotal: number, mode = calcMode) {
    const safeAtt = Math.max(10, nextAttendees || 10);
    if (mode === "from_per_person") {
      setForm((p) => ({
        ...p,
        attendee_count: nextAttendees,
        budget_per_person: nextPP,
        total_budget: safeAtt * nextPP,
      }));
    } else {
      setForm((p) => ({
        ...p,
        attendee_count: nextAttendees,
        total_budget: nextTotal,
        budget_per_person: Math.round(nextTotal / safeAtt),
      }));
    }
  }

  function toggleArrayField(
    field: "cuisines" | "meal_types" | "dietary_preferences" | "additional_requirements",
    val: string
  ) {
    setForm((prev) => {
      const current = prev[field];
      const next = current.includes(val)
        ? current.filter((x) => x !== val)
        : [...current, val];
      return { ...prev, [field]: next };
    });
  }

  function validateStep(currentStep: number): string | null {
    if (currentStep === 0) {
      if (!form.event_name.trim()) return "Please enter an event name.";
      if (!form.event_date) return "Please select an event date.";
    }
    if (currentStep === 1) {
      if (!form.college_name.trim() || !form.venue.trim() || !form.city.trim()) {
        return "Please enter college name, venue, and city.";
      }
    }
    if (currentStep === 2) {
      if (form.attendee_count < 10) return "Expected attendees must be at least 10.";
      if (form.vegetarian_count > form.attendee_count || form.jain_count > form.attendee_count) {
        return "Vegetarian and Jain counts cannot exceed total expected attendees.";
      }
    }
    if (currentStep === 3) {
      if (form.total_budget <= 0 || form.budget_per_person <= 0) {
        return "Please enter a valid budget.";
      }
    }
    if (currentStep === 4) {
      if (form.cuisines.length === 0) return "Select at least one cuisine preference.";
      if (form.meal_types.length === 0) return "Select at least one meal type.";
    }
    return null;
  }

  function nextStep() {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError("");
    setStep((s) => Math.min(STEPS.length - 1, s + 1));
  }

  async function submitEvent(action: "draft" | "ai" | "vendors") {
    for (let i = 0; i < 5; i++) {
      const err = validateStep(i);
      if (err && action !== "draft") {
        setError(err);
        setStep(i);
        return;
      }
    }
    setError("");
    setSubmitting(true);
    try {
      const url = editId ? `/api/events/${editId}` : "/api/events";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          status: action === "draft" ? "draft" : "planning",
        }),
      });
      const data = (await res.json()) as { event?: PartyEvent; error?: string };
      if (!res.ok || !data.event) {
        setError(data.error || "Could not save event.");
        return;
      }

      addToast(
        action === "draft"
          ? "Event saved as draft"
          : editId
            ? "Event updated successfully"
            : "Event created successfully!",
        "success"
      );

      if (action === "ai") {
        router.push(`/ai-planner?eventId=${data.event.id}`);
      } else if (action === "vendors") {
        router.push(`/vendors?eventId=${data.event.id}`);
      } else {
        router.push(`/events?eventId=${data.event.id}`);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">
              {editId ? "Edit Event Requirements" : "Create New College Event"}
            </h1>
            <p className="text-sm text-gray-600">
              Complete the 7-step requirement brief to generate an AI food plan and match bulk vendors.
            </p>
          </div>
          {!editId && (
            <button
              type="button"
              onClick={fillCulturalFestDemo}
              className="px-3.5 py-2 rounded-xl bg-[#FFF4EC] border border-orange-200 hover:bg-orange-100 text-xs font-semibold text-[#FC8019]"
            >
              Pre-fill Adappt Demo (250 pax · ₹30,000)
            </button>
          )}
        </div>

        {/* Accessible Step Indicator */}
        <nav aria-label="Progress" className="bg-white rounded-2xl border border-gray-200 p-4">
          <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {STEPS.map((label, idx) => {
              const done = idx < step;
              const current = idx === step;
              return (
                <li key={label} aria-current={current ? "step" : undefined}>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setStep(idx);
                    }}
                    className={`w-full text-left p-2 rounded-xl border text-xs transition ${
                      current
                        ? "border-[#FC8019] bg-[#FFF4EC] text-[#202124] font-semibold"
                        : done
                          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                          current
                            ? "bg-[#FC8019] text-white"
                            : done
                              ? "bg-[#1BA672] text-white"
                              : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {done ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>
                      <span className="truncate">{label}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700"
          >
            {error}
          </div>
        )}

        {/* Step Content Card */}
        <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-xs space-y-6">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#202124]">Step 1: Event Details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="ev-name" className="block text-xs font-semibold text-gray-700 mb-1">
                    Event name *
                  </label>
                  <input
                    id="ev-name"
                    type="text"
                    required
                    value={form.event_name}
                    onChange={(e) => setForm({ ...form, event_name: e.target.value })}
                    placeholder="e.g. Adappt"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ev-cat" className="block text-xs font-semibold text-gray-700 mb-1">
                    Event category *
                  </label>
                  <select
                    id="ev-cat"
                    value={form.event_category}
                    onChange={(e) => setForm({ ...form, event_category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ev-date" className="block text-xs font-semibold text-gray-700 mb-1">
                    Event date *
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    required
                    value={form.event_date}
                    onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ev-meal" className="block text-xs font-semibold text-gray-700 mb-1">
                    Primary meal time
                  </label>
                  <select
                    id="ev-meal"
                    value={form.meal_time}
                    onChange={(e) => setForm({ ...form, meal_time: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  >
                    {MEAL_TYPES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="ev-start" className="block text-xs font-semibold text-gray-700 mb-1">
                      Event start time
                    </label>
                    <input
                      id="ev-start"
                      type="time"
                      value={form.start_time}
                      onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="ev-serve" className="block text-xs font-semibold text-gray-700 mb-1">
                      Food serving time
                    </label>
                    <input
                      id="ev-serve"
                      type="time"
                      value={form.serving_time}
                      onChange={(e) => setForm({ ...form, serving_time: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-[#202124]">Step 2: Event Location</h2>
                <button
                  type="button"
                  onClick={detectCurrentLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#202124] hover:bg-black disabled:opacity-60 text-white text-xs font-semibold"
                >
                  <LocateFixed className="w-3.5 h-3.5 text-[#FC8019]" />
                  {locating ? "Detecting GPS..." : "Use my current location"}
                </button>
              </div>

              {locationHint && (
                <p
                  role="status"
                  className="text-xs px-3 py-2 rounded-xl bg-[#FFF4EC] border border-orange-200 text-[#202124]"
                >
                  {locationHint}
                </p>
              )}

              <div>
                <p className="text-xs font-semibold text-gray-600 mb-1.5">
                  Campus location suggestions:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {CAMPUS_LOCATIONS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setForm((p) => ({
                          ...p,
                          college_name: preset.college_name,
                          venue: preset.venue,
                          address: preset.address,
                          city: preset.city,
                          state: preset.state,
                          pin_code: preset.pin_code,
                          map_location: preset.map_location,
                        }));
                        setLocationHint(`Selected campus preset: ${preset.label}`);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FFF4EC] text-[#FC8019] text-xs font-semibold hover:bg-orange-100"
                    >
                      <MapPin className="w-3 h-3" />
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="loc-college" className="block text-xs font-semibold text-gray-700 mb-1">
                    College name *
                  </label>
                  <input
                    id="loc-college"
                    type="text"
                    value={form.college_name}
                    onChange={(e) => setForm({ ...form, college_name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="loc-venue" className="block text-xs font-semibold text-gray-700 mb-1">
                    Venue name *
                  </label>
                  <input
                    id="loc-venue"
                    type="text"
                    value={form.venue}
                    onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    placeholder="e.g. Main Auditorium Lawn"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="loc-addr" className="block text-xs font-semibold text-gray-700 mb-1">
                    Complete delivery address (with Mumbai locality suggestions)
                  </label>
                  <input
                    id="loc-addr"
                    type="text"
                    list="mumbai-locality-list"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                  <datalist id="mumbai-locality-list">
                    {MUMBAI_LOCALITY_SUGGESTIONS.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="loc-city" className="block text-xs font-semibold text-gray-700 mb-1">
                    City *
                  </label>
                  <input
                    id="loc-city"
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="loc-state" className="block text-xs font-semibold text-gray-700 mb-1">
                      State
                    </label>
                    <input
                      id="loc-state"
                      type="text"
                      value={form.state}
                      onChange={(e) => setForm({ ...form, state: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="loc-pin" className="block text-xs font-semibold text-gray-700 mb-1">
                      PIN code
                    </label>
                    <input
                      id="loc-pin"
                      type="text"
                      inputMode="numeric"
                      value={form.pin_code}
                      onChange={(e) => setForm({ ...form, pin_code: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-300 text-sm"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="loc-map" className="block text-xs font-semibold text-gray-700 mb-1">
                    Map pin / Campus gate reference (Simulated selector)
                  </label>
                  <input
                    id="loc-map"
                    type="text"
                    value={form.map_location}
                    onChange={(e) => setForm({ ...form, map_location: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-[#202124]">Step 3: Attendee Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="att-exp" className="block text-xs font-semibold text-gray-700 mb-1">
                    Expected attendees *
                  </label>
                  <input
                    id="att-exp"
                    type="number"
                    min={10}
                    max={2000}
                    value={form.attendee_count}
                    onChange={(e) =>
                      updateBudget(
                        Number(e.target.value),
                        form.budget_per_person,
                        form.total_budget
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="att-min" className="block text-xs font-semibold text-gray-700 mb-1">
                    Minimum expected
                  </label>
                  <input
                    id="att-min"
                    type="number"
                    min={10}
                    value={form.min_attendees}
                    onChange={(e) => setForm({ ...form, min_attendees: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="att-max" className="block text-xs font-semibold text-gray-700 mb-1">
                    Maximum expected
                  </label>
                  <input
                    id="att-max"
                    type="number"
                    min={10}
                    value={form.max_attendees}
                    onChange={(e) => setForm({ ...form, max_attendees: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label htmlFor="att-veg" className="block text-xs font-semibold text-gray-700 mb-1">
                    Vegetarian attendees (max {form.attendee_count})
                  </label>
                  <input
                    id="att-veg"
                    type="number"
                    min={0}
                    max={form.attendee_count}
                    value={form.vegetarian_count}
                    onChange={(e) => setForm({ ...form, vegetarian_count: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="att-jain" className="block text-xs font-semibold text-gray-700 mb-1">
                    Jain meal requirements (max {form.attendee_count})
                  </label>
                  <input
                    id="att-jain"
                    type="number"
                    min={0}
                    max={form.attendee_count}
                    value={form.jain_count}
                    onChange={(e) => setForm({ ...form, jain_count: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="att-other" className="block text-xs font-semibold text-gray-700 mb-1">
                    Other dietary requirements
                  </label>
                  <input
                    id="att-other"
                    type="text"
                    value={form.other_dietary}
                    onChange={(e) => setForm({ ...form, other_dietary: e.target.value })}
                    placeholder="e.g. Nut allergy notes, vegan meals for 5 faculty guests"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#202124]">Step 4: Budget</h2>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setCalcMode("from_per_person")}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                    calcMode === "from_per_person"
                      ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019]"
                      : "border-gray-200 text-gray-700"
                  }`}
                >
                  Calculate Total from Per-Person Budget
                </button>
                <button
                  type="button"
                  onClick={() => setCalcMode("from_total")}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                    calcMode === "from_total"
                      ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019]"
                      : "border-gray-200 text-gray-700"
                  }`}
                >
                  Calculate Per-Person from Total Budget
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bud-pp" className="block text-xs font-semibold text-gray-700 mb-1">
                    Budget per person (₹)
                  </label>
                  <input
                    id="bud-pp"
                    type="number"
                    min={40}
                    value={form.budget_per_person}
                    onChange={(e) =>
                      updateBudget(
                        form.attendee_count,
                        Number(e.target.value),
                        form.total_budget,
                        "from_per_person"
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="bud-total" className="block text-xs font-semibold text-gray-700 mb-1">
                    Total food budget (₹)
                  </label>
                  <input
                    id="bud-total"
                    type="number"
                    min={500}
                    value={form.total_budget}
                    onChange={(e) =>
                      updateBudget(
                        form.attendee_count,
                        form.budget_per_person,
                        Number(e.target.value),
                        "from_total"
                      )
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#FFF4EC] border border-orange-200">
                <p className="text-xs font-semibold text-[#FC8019] uppercase tracking-wider">
                  Live Budget Calculation
                </p>
                <p className="text-lg font-bold text-[#202124] mt-1">
                  {form.attendee_count} attendees × {formatINR(form.budget_per_person)} per person ={" "}
                  <span className="text-[#FC8019]">{formatINR(form.total_budget)}</span> total budget
                </p>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#202124]">Step 5: Food Preferences</h2>

              <fieldset>
                <legend className="text-xs font-semibold text-gray-700 mb-2">
                  Cuisine options (select multiple) *
                </legend>
                <div className="flex flex-wrap gap-2">
                  {CUISINES.map((c) => {
                    const checked = form.cuisines.includes(c);
                    return (
                      <label
                        key={c}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                          checked
                            ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019] font-semibold"
                            : "border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayField("cuisines", c)}
                          className="accent-[#FC8019]"
                        />
                        {c}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold text-gray-700 mb-2">Meal type *</legend>
                <div className="flex flex-wrap gap-2">
                  {MEAL_TYPES.map((m) => {
                    const checked = form.meal_types.includes(m);
                    return (
                      <label
                        key={m}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                          checked
                            ? "bg-[#FFF4EC] border-[#FC8019] text-[#FC8019] font-semibold"
                            : "border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayField("meal_types", m)}
                          className="accent-[#FC8019]"
                        />
                        {m}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-xs font-semibold text-gray-700 mb-2">
                  Dietary preferences
                </legend>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTS.map((d) => {
                    const checked = form.dietary_preferences.includes(d);
                    return (
                      <label
                        key={d}
                        className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                          checked
                            ? "bg-emerald-50 border-[#1BA672] text-[#1BA672] font-semibold"
                            : "border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayField("dietary_preferences", d)}
                          className="accent-[#1BA672]"
                        />
                        {d}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="pref-custom" className="block text-xs font-semibold text-gray-700 mb-1">
                  Custom food preferences
                </label>
                <input
                  id="pref-custom"
                  type="text"
                  value={form.custom_food_preferences}
                  onChange={(e) => setForm({ ...form, custom_food_preferences: e.target.value })}
                  placeholder="e.g. Low oil, include gulab jamun, separate spice level"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                />
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold text-[#202124]">Step 6: Additional Requirements</h2>
              <fieldset>
                <legend className="text-xs font-semibold text-gray-700 mb-2">
                  Select service &amp; packaging options
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ADDITIONAL_OPTS.map((opt) => {
                    const checked = form.additional_requirements.includes(opt);
                    return (
                      <label
                        key={opt}
                        className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-medium cursor-pointer ${
                          checked
                            ? "bg-[#FFF4EC] border-[#FC8019] text-[#202124] font-semibold"
                            : "border-gray-200 text-gray-700 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleArrayField("additional_requirements", opt)}
                          className="accent-[#FC8019]"
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="add-notes" className="block text-xs font-semibold text-gray-700 mb-1">
                  Special instructions (optional)
                </label>
                <textarea
                  id="add-notes"
                  rows={3}
                  value={form.special_instructions}
                  onChange={(e) => setForm({ ...form, special_instructions: e.target.value })}
                  placeholder="e.g. Gate entry timing, vehicle pass requirements, Jain counter labelling"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
                />
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#202124]">Step 7: Review &amp; Submit</h2>
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="text-xs font-semibold text-[#FC8019] hover:underline"
                >
                  Edit details
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Event &amp; Timing</p>
                  <p className="font-bold text-[#202124]">{form.event_name || "Untitled Event"}</p>
                  <p className="text-xs text-gray-700">
                    {form.event_category} · {form.event_date} · {form.meal_time} (Serving {form.serving_time})
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Venue</p>
                  <p className="font-bold text-[#202124]">
                    {form.venue}, {form.college_name}
                  </p>
                  <p className="text-xs text-gray-700">
                    {form.address}, {form.city} - {form.pin_code}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-1.5">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Attendees &amp; Dietary</p>
                  <p className="font-bold text-[#202124]">
                    {form.attendee_count} expected ({form.min_attendees}–{form.max_attendees})
                  </p>
                  <p className="text-xs text-gray-700">
                    Vegetarian: {form.vegetarian_count} · Jain: {form.jain_count}
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FFF4EC] border border-orange-200 space-y-1.5">
                  <p className="text-xs font-semibold text-[#FC8019] uppercase">Budget</p>
                  <p className="font-bold text-[#202124] text-base">
                    {formatINR(form.total_budget)} total
                  </p>
                  <p className="text-xs text-gray-700">
                    {formatINR(form.budget_per_person)} per person
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F7F7F7] space-y-2 text-xs">
                <p>
                  <strong>Cuisines:</strong> {form.cuisines.join(", ") || "None"}
                </p>
                <p>
                  <strong>Meal Types:</strong> {form.meal_types.join(", ") || "None"}
                </p>
                <p>
                  <strong>Dietary Preferences:</strong>{" "}
                  {form.dietary_preferences.join(", ") || "None"}
                </p>
                <p>
                  <strong>Additional Services:</strong>{" "}
                  {form.additional_requirements.join(", ") || "None"}
                </p>
                {form.special_instructions && (
                  <p>
                    <strong>Instructions:</strong> {form.special_instructions}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitEvent("draft")}
                  className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-sm font-semibold text-gray-700"
                >
                  <Save className="w-4 h-4" />
                  Save as Draft
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitEvent("ai")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-sm font-semibold shadow-xs"
                >
                  <Sparkles className="w-4 h-4" />
                  {submitting ? "Saving..." : "Save & Generate AI Food Plan"}
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitEvent("vendors")}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#202124] hover:bg-black text-white text-sm font-semibold"
                >
                  <Store className="w-4 h-4" />
                  Save &amp; Find Restaurants
                </button>
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          {step < 6 && (
            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
              <button
                type="button"
                disabled={step === 0}
                onClick={() => {
                  setError("");
                  setStep((s) => Math.max(0, s - 1));
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 disabled:opacity-40 hover:bg-gray-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Previous
              </button>
              <button
                type="button"
                onClick={nextStep}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-sm font-semibold"
              >
                Next Step
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export default function CreateEventPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading event wizard...</div>}>
      <CreateEventWizard />
    </Suspense>
  );
}
