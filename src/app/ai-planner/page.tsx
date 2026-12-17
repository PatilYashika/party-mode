"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  IndianRupee,
  Send,
  Sparkles,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR } from "@/lib/format";
import type { AIFoodPlanResult, PartyEvent } from "@/lib/types";

const SUGGESTED_PROMPTS = [
  "We are organising Adappt cultural fest at NMIMS MPSTME Mumbai for 250 students. Our budget is ₹120 per person. We need vegetarian lunch and Jain food for 30 students.",
  "We are hosting Indian Automation Games for 150 students in Vile Parle West, Mumbai. Budget ₹125 per person for Indo-Chinese dinner boxes with 10 Jain meals.",
  "BuildAndGrow AI Hackathon for 60 attendees at NMIMS MPSTME needing South Indian breakfast and filter coffee within ₹100 per person.",
];

interface ChatEntry {
  id: string;
  role: "assistant" | "user";
  text: string;
  plan?: AIFoodPlanResult;
}

function AIPlannerContent() {
  const { user, addToast } = useApp();
  const searchParams = useSearchParams();
  const eventIdParam = searchParams.get("eventId") || "";

  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(eventIdParam);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "intro",
      role: "assistant",
      text: "Hi! I'm your Party Mode AI Food Planner. Tell me about your event, and I'll help you create a suitable food plan within your budget.",
    },
  ]);

  useEffect(() => {
    if (!user) return;
    fetch("/api/events", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { events?: PartyEvent[] } | null) => {
        if (d?.events) {
          setEvents(d.events);
          if (!selectedEventId && d.events.length > 0) {
            setSelectedEventId(eventIdParam || d.events[0].id);
          }
        }
      });
  }, [user, eventIdParam]);

  const activeEvent = events.find((e) => e.id === selectedEventId) || null;

  async function runPlan(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
    ]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: trimmed,
          eventId: selectedEventId || undefined,
        }),
      });
      const data = (await res.json()) as { plan?: AIFoodPlanResult; error?: string };
      if (!res.ok || !data.plan) {
        addToast(data.error || "Could not generate food plan", "error");
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.plan!.summary,
          plan: data.plan,
        },
      ]);
      addToast("AI Food Plan generated!", "success");
    } finally {
      setLoading(false);
    }
  }

  function handleGenerateFromEvent() {
    if (!activeEvent) return;
    const prompt = `We are organising ${activeEvent.event_name} (${activeEvent.event_category}) for ${activeEvent.attendee_count} students. Our budget is ₹${activeEvent.budget_per_person} per person (total ₹${activeEvent.total_budget}). We need ${activeEvent.cuisines.join(", ")} ${activeEvent.meal_time.toLowerCase()} with ${activeEvent.vegetarian_count} vegetarian and ${activeEvent.jain_count} Jain meals.`;
    runPlan(prompt);
  }

  const latestPlan = [...messages].reverse().find((m) => m.plan)?.plan;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124] flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-[#FC8019]" />
              AI Event Food Planner
            </h1>
            <p className="text-sm text-gray-600">
              Natural-language menu planning, portion estimation, budget breakdown, and partner explanations.
            </p>
          </div>
          <span className="text-xs px-3 py-1.5 rounded-full bg-[#FFF4EC] border border-orange-200 text-[#FC8019] font-semibold">
            {latestPlan?.engineMode === "llm"
              ? "Live LLM + Vendor Catalog"
              : "Deterministic Demo AI Engine"}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Chat Interface */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 shadow-xs flex flex-col min-h-[580px]">
            <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-600">Suggested Prompts:</span>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTED_PROMPTS.map((sp, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => runPlan(sp)}
                    className="text-[11px] px-2.5 py-1 rounded-full bg-[#FFF4EC] hover:bg-orange-100 text-[#FC8019] font-medium transition"
                  >
                    {i === 0
                      ? "Adappt (250 Pax · ₹120/pp)"
                      : i === 1
                        ? "Indian Automation Games (150 Pax)"
                        : "BuildAndGrow AI Hackathon (60 Pax)"}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[520px]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[92%] rounded-2xl p-4 text-sm ${
                      m.role === "user"
                        ? "bg-[#202124] text-white"
                        : "bg-[#F7F7F7] border border-gray-200 text-[#202124]"
                    }`}
                  >
                    <p className="leading-relaxed">{m.text}</p>

                    {m.plan && (
                      <div className="mt-4 space-y-4 pt-3 border-t border-gray-200">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="bg-white p-2.5 rounded-xl border border-gray-200">
                            <span className="text-gray-500 block">Attendees</span>
                            <strong className="text-sm">{m.plan.extracted.attendees}</strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-gray-200">
                            <span className="text-gray-500 block">Budget / Person</span>
                            <strong className="text-sm">
                              {formatINR(m.plan.extracted.budgetPerPerson)}
                            </strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-gray-200">
                            <span className="text-gray-500 block">Total Budget</span>
                            <strong className="text-sm">
                              {formatINR(m.plan.extracted.totalBudget)}
                            </strong>
                          </div>
                          <div className="bg-white p-2.5 rounded-xl border border-gray-200">
                            <span className="text-gray-500 block">Jain Meals</span>
                            <strong className="text-sm">{m.plan.extracted.jainCount}</strong>
                          </div>
                        </div>

                        {m.plan.alternativeSuggestion && (
                          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                            <strong>Budget Optimization Tip:</strong> {m.plan.alternativeSuggestion}
                          </div>
                        )}

                        {m.plan.followUpQuestions.length > 0 && (
                          <div className="p-3 rounded-xl bg-white border border-gray-200 text-xs space-y-1">
                            <p className="font-semibold text-[#202124]">
                              Follow-up Questions to Refine Your Quote:
                            </p>
                            <ul className="list-disc pl-4 space-y-0.5 text-gray-600">
                              {m.plan.followUpQuestions.map((q, idx) => (
                                <li key={idx}>{q}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="text-xs text-gray-500 italic">
                  Party Mode AI is calculating quantities and matching Event-Ready Partners...
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runPlan(input);
              }}
              className="p-4 border-t border-gray-200 flex gap-2"
            >
              <input
                type="text"
                aria-label="Describe your event food requirements"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. Cultural fest for 250 students, ₹120/plate veg lunch + 30 Jain..."
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] disabled:opacity-50 text-white font-semibold text-sm inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </div>

          {/* Right: Event Context + Generated Plan & Budget Breakdown */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#202124]">Event Context Panel</h2>
                <Link href="/create-event" className="text-xs font-semibold text-[#FC8019] hover:underline">
                  + New Event
                </Link>
              </div>
              <select
                aria-label="Choose saved event context"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
              >
                <option value="">No event linked (free-form chat)</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.event_name} ({ev.attendee_count} pax · {formatINR(ev.total_budget)})
                  </option>
                ))}
              </select>

              {activeEvent && (
                <div className="p-3 rounded-xl bg-[#F7F7F7] text-xs space-y-1">
                  <p className="font-semibold text-[#202124]">{activeEvent.event_name}</p>
                  <p className="text-gray-600">
                    {activeEvent.attendee_count} attendees · {formatINR(activeEvent.budget_per_person)}/person ·{" "}
                    {formatINR(activeEvent.total_budget)} total
                  </p>
                  <p className="text-gray-600">
                    Veg: {activeEvent.vegetarian_count} · Jain: {activeEvent.jain_count} ·{" "}
                    {activeEvent.cuisines.join(", ")}
                  </p>
                  <button
                    type="button"
                    onClick={handleGenerateFromEvent}
                    disabled={loading}
                    className="mt-2 w-full py-2 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Generate Plan from This Event
                  </button>
                </div>
              )}
            </div>

            {latestPlan ? (
              <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#202124] flex items-center gap-1.5">
                    <UtensilsCrossed className="w-4 h-4 text-[#FC8019]" />
                    Generated Food Plan
                  </h2>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                    Estimate Only
                  </span>
                </div>

                {/* Suggested Menu & Quantities */}
                <div className="space-y-2">
                  {latestPlan.suggestedMenu.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-between gap-2 p-2.5 rounded-xl bg-[#F7F7F7] text-xs"
                    >
                      <div>
                        <span className="text-[10px] font-semibold text-[#FC8019] uppercase">
                          {item.category}
                        </span>
                        <p className="font-semibold text-[#202124]">{item.item}</p>
                      </div>
                      <span className="text-gray-600 text-right shrink-0">{item.portionEstimate}</span>
                    </div>
                  ))}
                </div>

                {/* Budget Breakdown */}
                <div className="p-4 rounded-2xl bg-[#FFF4EC] border border-orange-200 space-y-1.5 text-xs">
                  <p className="font-bold text-[#202124] flex items-center gap-1.5">
                    <IndianRupee className="w-4 h-4 text-[#FC8019]" />
                    Budget Breakdown (Illustrative Estimate)
                  </p>
                  <div className="flex justify-between">
                    <span>Available Total Budget</span>
                    <strong>{formatINR(latestPlan.extracted.totalBudget)}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Illustrative Package ({latestPlan.extracted.attendees} ×{" "}
                      {formatINR(latestPlan.costEstimate.estimatedPerPlate)})
                    </span>
                    <strong>{formatINR(latestPlan.costEstimate.illustrativePackageTotal)}</strong>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-orange-200">
                    <span>Estimated Remaining Buffer</span>
                    <strong
                      className={
                        latestPlan.costEstimate.estimatedRemainingBudget >= 0
                          ? "text-[#1BA672]"
                          : "text-red-600"
                      }
                    >
                      {formatINR(latestPlan.costEstimate.estimatedRemainingBudget)}
                    </strong>
                  </div>
                  <p className="text-[11px] text-gray-600 pt-1 flex items-start gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                    {latestPlan.costEstimate.disclaimer}
                  </p>
                </div>

                {/* Recommended Vendor Explanations */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Why These Vendors Are Recommended
                  </h3>
                  {latestPlan.recommendedVendors.map((rv) => (
                    <div
                      key={rv.vendorId}
                      className="p-3.5 rounded-2xl border border-gray-200 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#202124]">{rv.businessName}</p>
                          <p className="text-gray-500">{rv.packageName}</p>
                        </div>
                        <span className="font-bold text-[#FC8019]">
                          {formatINR(rv.pricePerPerson)}/plate
                        </span>
                      </div>
                      <ul className="space-y-1 text-[11px] text-gray-600">
                        <li className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1BA672] shrink-0 mt-0.5" />
                          <span>{rv.reasons.budgetMatch}</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1BA672] shrink-0 mt-0.5" />
                          <span>{rv.reasons.dietaryConfirmation}</span>
                        </li>
                        <li className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#1BA672] shrink-0 mt-0.5" />
                          <span>{rv.reasons.capacityConfirmation}</span>
                        </li>
                      </ul>
                      <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-lg">
                        Pending Confirmation: {rv.reasons.requiresVendorConfirmation}
                      </p>
                      <Link
                        href={`/vendors/${rv.vendorId}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FC8019] hover:underline"
                      >
                        <Store className="w-3.5 h-3.5" />
                        Inspect Vendor &amp; Request Quote →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-6 text-center text-xs text-gray-500">
                Click a suggested prompt or &quot;Generate Plan from This Event&quot; to view your structured
                menu, quantity estimates, and vendor match explanations here.
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

export default function AIPlannerPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading AI Food Planner...</div>}>
      <AIPlannerContent />
    </Suspense>
  );
}
