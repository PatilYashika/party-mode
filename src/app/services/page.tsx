"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ConciergeBell, PlusCircle } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { formatINR } from "@/lib/format";
import type { EventServiceItem, Quotation } from "@/lib/types";

export default function ServicesPage() {
  const { user, addToast } = useApp();
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [selectedQuoteId, setSelectedQuoteId] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/services", { cache: "no-store" }).then((r) => r.json()),
      user
        ? fetch("/api/quotations", { cache: "no-store" }).then((r) => r.json())
        : Promise.resolve({ quotations: [] }),
    ])
      .then(([sData, qData]) => {
        setServices(sData.services || []);
        const openQuotes = (qData.quotations || []).filter(
          (q: Quotation) => q.status !== "accepted" && q.status !== "rejected"
        );
        setQuotations(openQuotes);
        if (openQuotes.length > 0) setSelectedQuoteId(openQuotes[0].id);
      })
      .finally(() => setLoading(false));
  }, [user]);

  async function addServiceToQuote(serviceName: string) {
    if (!selectedQuoteId) {
      addToast("Please request or select an active quotation first", "error");
      return;
    }
    const target = quotations.find((q) => q.id === selectedQuoteId);
    if (!target) return;

    if (target.selected_services.includes(serviceName)) {
      addToast("This service is already included in the selected quotation", "info");
      return;
    }

    const updatedServices = [...target.selected_services, serviceName];
    const res = await fetch(`/api/quotations/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_services",
        selected_services: updatedServices,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as { quotation: Quotation };
      setQuotations((prev) =>
        prev.map((q) => (q.id === data.quotation.id ? data.quotation : q))
      );
      addToast(`Added "${serviceName}" to quotation!`, "success");
    } else {
      addToast("Could not add service to quotation", "error");
    }
  }

  const activeQuote = quotations.find((q) => q.id === selectedQuoteId) || null;

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124] flex items-center gap-2">
              <ConciergeBell className="w-6 h-6 text-[#FC8019]" />
              Additional Event Services (Demo)
            </h1>
            <p className="text-sm text-gray-600">
              Add serving staff, buffet chafing setups, live counters, or eco-friendly cutlery directly
              to your event quotation.
            </p>
          </div>
          <Link
            href="/quotations"
            className="px-4 py-2.5 rounded-xl bg-[#202124] text-white text-xs font-semibold"
          >
            Review Quotations →
          </Link>
        </div>

        {/* Target Quotation Selector */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
          {quotations.length > 0 ? (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="srv-qt" className="text-xs font-semibold text-gray-700">
                Attach services to quotation:
              </label>
              <select
                id="srv-qt"
                value={selectedQuoteId}
                onChange={(e) => setSelectedQuoteId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-gray-300 text-xs"
              >
                {quotations.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.event_name} — {q.vendor_name} ({formatINR(q.total_amount)})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <p className="text-xs text-amber-700">
              No open quotations yet. Request a quotation from any vendor to attach additional services.
            </p>
          )}
          {activeQuote && (
            <span className="text-xs font-semibold text-[#1BA672]">
              {activeQuote.selected_services.length} service(s) attached
            </span>
          )}
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500">
            Loading services...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {services.map((srv) => {
              const attached = activeQuote?.selected_services.includes(srv.service_name);
              return (
                <div
                  key={srv.id}
                  className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF4EC] text-[#FC8019] uppercase">
                        {srv.category}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                          srv.availability === "available"
                            ? "bg-emerald-50 text-[#1BA672]"
                            : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {srv.availability.replace("_", " ")}
                      </span>
                    </div>
                    <h2 className="font-bold text-base text-[#202124] mt-3">{srv.service_name}</h2>
                    <p className="text-xs text-gray-500 mt-0.5">Partner: {srv.partner_name}</p>
                    <p className="text-xs text-gray-600 mt-2 leading-relaxed">{srv.description}</p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 space-y-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-xs text-gray-500">Estimated Price</span>
                      <span className="text-base font-bold text-[#202124]">
                        {formatINR(srv.estimated_price)}{" "}
                        <span className="text-[11px] font-normal text-gray-500">
                          {srv.pricing_unit}
                        </span>
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(attached) || quotations.length === 0}
                      onClick={() => addServiceToQuote(srv.service_name)}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                        attached
                          ? "bg-emerald-50 text-[#1BA672] border border-emerald-200"
                          : "bg-[#FC8019] hover:bg-[#E56D0C] disabled:opacity-50 text-white"
                      }`}
                    >
                      {attached ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Added to Quotation
                        </>
                      ) : (
                        <>
                          <PlusCircle className="w-4 h-4" /> Add to Quotation
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
