"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, GitCompareArrows, Star, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { QuotationModal } from "@/components/QuotationModal";
import { formatINR } from "@/lib/format";
import type { EventServiceItem, PartyEvent, ShortlistItem, Vendor } from "@/lib/types";

export default function ShortlistPage() {
  const router = useRouter();
  const { user, compareIds, toggleCompare, addToast } = useApp();

  const [items, setItems] = useState<ShortlistItem[]>([]);
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [quoteVendor, setQuoteVendor] = useState<{ vendor: Vendor; eventId: string } | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, eRes, srvRes] = await Promise.all([
        fetch("/api/shortlists", { cache: "no-store" }),
        fetch("/api/events", { cache: "no-store" }),
        fetch("/api/services", { cache: "no-store" }),
      ]);
      if (sRes.ok) {
        const d = (await sRes.json()) as { shortlists: ShortlistItem[] };
        setItems(d.shortlists || []);
      }
      if (eRes.ok) {
        const d = (await eRes.json()) as { events: PartyEvent[] };
        setEvents(d.events || []);
      }
      if (srvRes.ok) {
        const d = (await srvRes.json()) as { services: EventServiceItem[] };
        setServices(d.services || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      void Promise.resolve().then(() => load());
    }
  }, [user, load]);

  async function removeItem(id: string) {
    const res = await fetch(`/api/shortlists?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== id));
      addToast("Removed from shortlist", "info");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-heading text-2xl font-bold text-[#202124]">Shortlisted Vendors</h1>
            <p className="text-sm text-gray-600">
              Review your preferred event caterers, compare options, and request custom quotations.
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/compare"
              className="px-4 py-2.5 rounded-xl bg-[#202124] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <GitCompareArrows className="w-4 h-4 text-[#FC8019]" />
              Compare ({compareIds.length})
            </Link>
            <Link
              href="/vendors"
              className="px-4 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
            >
              Discover More
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500">
            Loading shortlisted vendors...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
            <h2 className="text-lg font-bold text-[#202124]">No vendors shortlisted yet</h2>
            <p className="text-xs text-gray-600">
              Explore Event-Ready Partners and click &quot;Shortlist&quot; to build your event candidate list.
            </p>
            <Link
              href="/vendors"
              className="inline-block px-5 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
            >
              Explore Vendors
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {items.map((item) => {
              const v = item.vendor;
              if (!v) return null;
              const isCompared = compareIds.includes(v.id);
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs flex flex-col"
                >
                  <div className="relative h-40">
                    <img src={v.image_url} alt={v.business_name} className="w-full h-full object-cover" />
                    {item.event && (
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[11px] font-semibold text-[#202124] shadow">
                        For: {item.event.event_name}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label={`Remove ${v.business_name}`}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-white/95 text-red-600 hover:bg-red-50 shadow"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-bold text-base text-[#202124]">{v.business_name}</h2>
                        <span className="text-xs font-bold flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {v.rating}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5">{v.cuisines.join(" · ")}</p>
                      <p className="text-xs font-semibold text-[#FC8019] mt-2">
                        From {formatINR(v.price_per_plate_min)}/plate · Capacity {v.minimum_order}–
                        {v.maximum_capacity}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() =>
                          setQuoteVendor({ vendor: v, eventId: item.event_id })
                        }
                        className="flex-1 py-2 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold inline-flex items-center justify-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Request Quote
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCompare(v.id)}
                        className={`px-3 py-2 rounded-xl border text-xs font-semibold ${
                          isCompared
                            ? "border-[#1BA672] bg-emerald-50 text-[#1BA672]"
                            : "border-gray-300 text-gray-700"
                        }`}
                      >
                        {isCompared ? "Comparing" : "Compare"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <QuotationModal
        open={Boolean(quoteVendor)}
        vendor={quoteVendor?.vendor || null}
        events={events}
        services={services}
        defaultEventId={quoteVendor?.eventId}
        onClose={() => setQuoteVendor(null)}
        onSuccess={() => router.push("/quotations")}
      />
    </AppShell>
  );
}
