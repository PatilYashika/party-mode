"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  GitCompareArrows,
  Info,
  LocateFixed,
  MapPin,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useApp } from "@/components/AppProvider";
import { QuotationModal } from "@/components/QuotationModal";
import { formatINR } from "@/lib/format";
import {
  CAMPUS_LOCATIONS,
  findNearestCampusPreset,
  getVendorCoords,
  haversineKm,
} from "@/lib/locations";
import type {
  SwiggyMCPCartPreview,
  SwiggyMCPDiscoveryItem,
  SwiggyMCPLiveCartResponse,
  SwiggyMCPMenuResponse,
  SwiggyMCPToolInfo,
} from "@/lib/swiggy-mcp";
import type { EventServiceItem, PartyEvent, Vendor } from "@/lib/types";

function VendorsContent() {
  const { user, compareIds, toggleCompare, addToast } = useApp();
  const searchParams = useSearchParams();
  const eventIdParam = searchParams.get("eventId") || "";
  const tabParam = searchParams.get("tab");
  const swiggyAuthParam = searchParams.get("swiggyAuth");
  const swiggyErrorParam = searchParams.get("swiggyError");

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [events, setEvents] = useState<PartyEvent[]>([]);
  const [services, setServices] = useState<EventServiceItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState(eventIdParam);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "event_ready" | "discovery" | "mcp">(
    tabParam === "mcp" ? "mcp" : "all"
  );
  const [maxPrice, setMaxPrice] = useState<number>(250);
  const [cuisine, setCuisine] = useState("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [jainOnly, setJainOnly] = useState(false);
  const [buffetOnly, setBuffetOnly] = useState(false);
  const [staffOnly, setStaffOnly] = useState(false);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [maxDistance, setMaxDistance] = useState<number>(20);
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [maxMinOrder, setMaxMinOrder] = useState<number>(500);
  const [sortBy, setSortBy] = useState<
    "recommended" | "nearest" | "lowest_price" | "highest_rated" | "best_budget" | "highest_capacity"
  >("recommended");

  // Location Preferences (Browser Geolocation + Campus Suggestions)
  const [selectedCampusId, setSelectedCampusId] = useState<string>("nmims-mpstme");
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number; label: string } | null>(null);
  const [locating, setLocating] = useState(false);

  // Swiggy MCP state
  const [mcpQuery, setMcpQuery] = useState("");
  const [mcpLoading, setMcpLoading] = useState(false);
  const [mcpItems, setMcpItems] = useState<SwiggyMCPDiscoveryItem[]>([]);
  const [mcpTools, setMcpTools] = useState<SwiggyMCPToolInfo[]>([]);
  const [mcpConnected, setMcpConnected] = useState(false);
  const [mcpNotice, setMcpNotice] = useState("");
  const [mcpLiveError, setMcpLiveError] = useState("");
  const [mcpMode, setMcpMode] = useState("");
  const [mcpMenu, setMcpMenu] = useState<SwiggyMCPMenuResponse | null>(null);
  const [mcpMenuLoading, setMcpMenuLoading] = useState(false);
  const [mcpLiveCart, setMcpLiveCart] = useState<SwiggyMCPLiveCartResponse | null>(null);
  const [mcpCartPreview, setMcpCartPreview] = useState<SwiggyMCPCartPreview | null>(null);

  // Quote modal
  const [quoteVendor, setQuoteVendor] = useState<Vendor | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/vendors", { cache: "no-store" }).then((r) => r.json()),
      user ? fetch("/api/events", { cache: "no-store" }).then((r) => r.json()) : Promise.resolve({ events: [] }),
      fetch("/api/services", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([vData, eData, sData]) => {
        setVendors(vData.vendors || []);
        const evList: PartyEvent[] = eData.events || [];
        setEvents(evList);
        if (!selectedEventId && evList.length > 0) {
          setSelectedEventId(eventIdParam || evList[0].id);
        }
        setServices(sData.services || []);
      })
      .finally(() => setLoading(false));
  }, [user, eventIdParam]);

  async function fetchMCP(q = mcpQuery) {
    setMcpLoading(true);
    setMcpLiveError("");
    try {
      const res = await fetch(
        `/api/mcp/swiggy?q=${encodeURIComponent(q)}&lat=${originLat}&lng=${originLng}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = (await res.json()) as {
          status?: { connected?: boolean };
          items: SwiggyMCPDiscoveryItem[];
          tools?: SwiggyMCPToolInfo[];
          notice: string;
          liveError?: string;
          mode: string;
        };
        setMcpConnected(Boolean(data.status?.connected));
        setMcpItems(data.items || []);
        setMcpTools(data.tools || []);
        setMcpNotice(data.notice || "");
        setMcpLiveError(data.liveError || "");
        setMcpMode(data.mode || "");
      }
    } finally {
      setMcpLoading(false);
    }
  }

  async function disconnectSwiggyOAuth() {
    const res = await fetch("/api/mcp/swiggy/oauth/disconnect", { method: "POST" });
    if (res.ok) {
      setMcpConnected(false);
      setMcpTools([]);
      setMcpMenu(null);
      setMcpLiveCart(null);
      addToast("Disconnected Swiggy OAuth session", "info");
      fetchMCP(mcpQuery);
    }
  }

  async function loadMCPMenu(restaurantId: string, page = 1) {
    setMcpMenuLoading(true);
    try {
      const res = await fetch(
        `/api/mcp/swiggy/menu?restaurantId=${encodeURIComponent(restaurantId)}&lat=${originLat}&lng=${originLng}&page=${page}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as { menu?: SwiggyMCPMenuResponse; error?: string };
      if (!res.ok || !data.menu) {
        addToast(data.error || "Could not load restaurant menu", "error");
        return;
      }
      setMcpMenu(data.menu);
    } finally {
      setMcpMenuLoading(false);
    }
  }

  async function loadLiveMCPCart() {
    const res = await fetch("/api/mcp/swiggy/cart", { cache: "no-store" });
    const data = (await res.json()) as { cart?: SwiggyMCPLiveCartResponse; error?: string };
    if (!res.ok || !data.cart) {
      addToast(data.error || "Could not read Swiggy cart", "error");
      return;
    }
    setMcpLiveCart(data.cart);
  }

  useEffect(() => {
    if (swiggyAuthParam === "connected") {
      addToast("Connected to Live Swiggy MCP via OAuth 2.1!", "success");
    } else if (swiggyErrorParam) {
      addToast(`Swiggy OAuth: ${swiggyErrorParam}`, "error");
    }
  }, [swiggyAuthParam, swiggyErrorParam, addToast]);

  useEffect(() => {
    if (tab === "mcp" && mcpItems.length === 0) {
      void Promise.resolve().then(() => fetchMCP(""));
    }
  }, [tab]);

  const activeEvent = events.find((e) => e.id === selectedEventId) || null;
  const targetAttendees = activeEvent?.attendee_count || 250;
  const targetBudgetPP = activeEvent?.budget_per_person || 120;

  const activeCampus =
    CAMPUS_LOCATIONS.find((c) => c.id === selectedCampusId) || CAMPUS_LOCATIONS[0];
  const originLat = userCoords ? userCoords.lat : activeCampus.lat;
  const originLng = userCoords ? userCoords.lng : activeCampus.lng;
  const originLabel = userCoords ? userCoords.label : activeCampus.label;

  function detectLocation() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      addToast("Browser geolocation is not supported on this device", "error");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const nearest = findNearestCampusPreset(latitude, longitude);
        setUserCoords({
          lat: latitude,
          lng: longitude,
          label: `Live GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)} · Near ${nearest.label})`,
        });
        setSelectedCampusId(nearest.id);
        setSortBy("nearest");
        addToast("Location updated using browser GPS", "success");
        setLocating(false);
      },
      () => {
        addToast("Location permission denied — using selected campus preference", "error");
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 7000 }
    );
  }

  function getDistanceKm(v: Vendor): number {
    const coords = getVendorCoords(v.location);
    return haversineKm(originLat, originLng, coords.lat, coords.lng);
  }

  const filteredVendors = useMemo(() => {
    return vendors
      .filter((v) => {
        if (tab === "event_ready" && v.listing_type !== "event_ready_partner") return false;
        if (tab === "discovery" && v.listing_type !== "swiggy_discovery") return false;
        if (
          search.trim() &&
          !v.business_name.toLowerCase().includes(search.toLowerCase()) &&
          !v.cuisines.some((c) => c.toLowerCase().includes(search.toLowerCase())) &&
          !v.location.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        if (v.price_per_plate_min > maxPrice) return false;
        if (cuisine !== "All" && !v.cuisines.includes(cuisine)) return false;
        if (vegOnly && !v.has_vegetarian) return false;
        if (jainOnly && !v.has_jain) return false;
        if (buffetOnly && !v.buffet_setup_available) return false;
        if (staffOnly && !v.serving_staff_available) return false;
        if (availableOnly && v.availability_status !== "available") return false;
        if (v.rating < minRating) return false;
        if (getDistanceKm(v) > maxDistance) return false;
        if (v.maximum_capacity < minCapacity) return false;
        if (v.minimum_order > maxMinOrder) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "nearest") return getDistanceKm(a) - getDistanceKm(b);
        if (sortBy === "lowest_price") return a.price_per_plate_min - b.price_per_plate_min;
        if (sortBy === "highest_rated") return b.rating - a.rating;
        if (sortBy === "highest_capacity") return b.maximum_capacity - a.maximum_capacity;
        if (sortBy === "best_budget") {
          return (
            Math.abs(a.price_per_plate_min - targetBudgetPP) -
            Math.abs(b.price_per_plate_min - targetBudgetPP)
          );
        }
        // Recommended: Event-Ready + fits capacity + fits budget + proximity + rating
        const score = (v: Vendor) =>
          (v.event_ready_status ? 40 : 0) +
          (v.maximum_capacity >= targetAttendees ? 25 : 0) +
          (v.price_per_plate_min <= targetBudgetPP ? 20 : 0) +
          Math.max(0, 10 - getDistanceKm(v)) +
          v.rating * 3;
        return score(b) - score(a);
      });
  }, [
    vendors,
    tab,
    search,
    maxPrice,
    cuisine,
    vegOnly,
    jainOnly,
    buffetOnly,
    staffOnly,
    availableOnly,
    minRating,
    maxDistance,
    minCapacity,
    maxMinOrder,
    sortBy,
    targetAttendees,
    targetBudgetPP,
    originLat,
    originLng,
  ]);

  function resetFilters() {
    setSearch("");
    setTab("all");
    setMaxPrice(250);
    setCuisine("All");
    setVegOnly(false);
    setJainOnly(false);
    setBuffetOnly(false);
    setStaffOnly(false);
    setAvailableOnly(false);
    setMinRating(0);
    setMaxDistance(20);
    setMinCapacity(0);
    setMaxMinOrder(500);
  }

  async function handleShortlist(vendorId: string) {
    const res = await fetch("/api/shortlists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId: selectedEventId || undefined, vendorId }),
    });
    if (res.ok) {
      const json = (await res.json()) as { alreadyShortlisted?: boolean };
      addToast(
        json.alreadyShortlisted ? "Already shortlisted for this event" : "Added to shortlist!",
        json.alreadyShortlisted ? "info" : "success"
      );
    } else {
      addToast("Sign in or create an event first", "error");
    }
  }

  async function previewMCPCart(item: SwiggyMCPDiscoveryItem) {
    const sample = item.sample_menu_items.slice(0, 2).map((m) => ({
      name: m.name,
      qty: 5,
      unit_price: m.price,
    }));
    const res = await fetch("/api/mcp/swiggy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurantId: item.mcp_id, items: sample }),
    });
    if (res.ok) {
      const data = (await res.json()) as { preview: SwiggyMCPCartPreview };
      setMcpCartPreview(data.preview);
      addToast("Previewed Swiggy MCP small-batch cart", "info");
    }
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#202124]">
              Find the Perfect Food Partner for Your Event
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Discover restaurants and event-ready caterers that match your budget, menu and event requirements.
            </p>
          </div>
          {compareIds.length >= 2 && (
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202124] hover:bg-black text-white text-xs font-semibold"
            >
              <GitCompareArrows className="w-4 h-4 text-[#FC8019]" />
              Compare {compareIds.length} Selected Vendors
            </Link>
          )}
        </div>

        {/* Location Preferences Bar */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#202124]">
              <MapPin className="w-4 h-4 text-[#FC8019]" />
              Location Preference:
            </span>
            <select
              aria-label="Campus or Mumbai locality preference"
              value={selectedCampusId}
              onChange={(e) => {
                setSelectedCampusId(e.target.value);
                setUserCoords(null);
              }}
              className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-medium"
            >
              {CAMPUS_LOCATIONS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={detectLocation}
              disabled={locating}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#202124] hover:bg-black disabled:opacity-60 text-white text-xs font-semibold"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#FC8019]" />
              {locating ? "Detecting GPS..." : "Use my current location"}
            </button>
          </div>
          <p className="text-[11px] text-gray-500">
            Distances measured from <strong className="text-[#202124]">{originLabel}</strong>
          </p>
        </div>

        {/* Event Context & Tabs */}
        <div className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: "all", label: "All Demo Partners & Listings" },
              { id: "event_ready", label: "Verified Event-Ready Partners" },
              { id: "discovery", label: "Swiggy Discovery Listings" },
              { id: "mcp", label: "Swiggy MCP Live/Adapter Discovery" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                  tab === t.id
                    ? "bg-[#FC8019] text-white"
                    : "bg-[#F7F7F7] text-gray-700 hover:bg-gray-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {events.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="ctx-evt" className="text-xs font-semibold text-gray-600">
                Pricing for:
              </label>
              <select
                id="ctx-evt"
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.event_name} ({ev.attendee_count} pax · {formatINR(ev.budget_per_person)}/pp)
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {tab === "mcp" ? (
          /* Swiggy MCP Integration View (OAuth 2.1 PKCE + Streamable HTTP + Mock Fallback) */
          <div className="space-y-5">
            <div className="bg-[#FFF4EC] border border-orange-200 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded text-[11px] font-bold text-white ${
                        mcpMode === "swiggy_mcp_live" ? "bg-[#1BA672]" : "bg-[#FC8019]"
                      }`}
                    >
                      {mcpMode === "swiggy_mcp_live" ? "LIVE SWIGGY MCP (OAUTH 2.1)" : "MOCK MCP ADAPTER"}
                    </span>
                    <h2 className="text-sm font-bold text-[#202124]">
                      Swiggy Food MCP — Streamable HTTP &amp; OAuth 2.1 PKCE
                    </h2>
                  </div>
                  <p className="text-xs text-gray-700">{mcpNotice}</p>
                  {mcpLiveError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-1.5 rounded-lg">
                      Live MCP Error: {mcpLiveError}
                    </p>
                  )}
                  <p className="text-[11px] text-gray-600">
                    <strong>Read-Only Safety Policy:</strong> Only discovery, menu lookup, and read-only cart
                    inspection are enabled. Order placement and mutating cart calls are disabled.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {mcpConnected ? (
                    <>
                      <button
                        type="button"
                        onClick={loadLiveMCPCart}
                        className="px-3.5 py-2 rounded-xl bg-white border border-emerald-300 text-[#1BA672] hover:bg-emerald-50 text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Inspect Live Cart (Read-Only)
                      </button>
                      <button
                        type="button"
                        onClick={disconnectSwiggyOAuth}
                        className="px-3.5 py-2 rounded-xl border border-red-200 bg-white text-red-600 hover:bg-red-50 text-xs font-semibold"
                      >
                        Disconnect Swiggy
                      </button>
                    </>
                  ) : (
                    <a
                      href="/api/mcp/swiggy/oauth/start"
                      className="px-4 py-2 rounded-xl bg-[#202124] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      Connect Swiggy Account (OAuth 2.1 PKCE)
                    </a>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-orange-200/70">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    fetchMCP(mcpQuery);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="search"
                    value={mcpQuery}
                    onChange={(e) => setMcpQuery(e.target.value)}
                    placeholder="Search Swiggy MCP (e.g. Dosa, Biryani, Vile Parle)"
                    className="px-3 py-2 rounded-xl border border-gray-300 bg-white text-xs w-64"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
                  >
                    Search MCP
                  </button>
                </form>

                {mcpTools.length > 0 && (
                  <p className="text-[11px] text-gray-600">
                    Discovered via <code>tools/list</code>:{" "}
                    <strong className="text-[#202124]">
                      {mcpTools.map((t) => t.name).slice(0, 6).join(", ")}
                      {mcpTools.length > 6 ? ` +${mcpTools.length - 6} more` : ""}
                    </strong>
                  </p>
                )}
              </div>
            </div>

            {mcpLoading ? (
              <p className="text-sm text-gray-500">Querying Swiggy MCP...</p>
            ) : mcpItems.length === 0 ? (
              <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                <p className="text-sm font-semibold text-gray-700">
                  No Swiggy MCP listings matched &quot;{mcpQuery}&quot;
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setMcpQuery("");
                    fetchMCP("");
                  }}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
                >
                  Reset MCP Search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {mcpItems.map((item) => (
                  <div
                    key={item.mcp_id}
                    className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            item.source_mode === "swiggy_mcp_live"
                              ? "bg-emerald-50 text-[#1BA672]"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {item.source_label}
                        </span>
                        {item.availability_status && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[#FFF4EC] text-[#FC8019]">
                            {item.availability_status}
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-base text-[#202124] mt-2">{item.name}</h3>
                      <p className="text-xs text-gray-500">
                        {item.area} · {item.cuisines.join(", ")}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-semibold">
                        <span className="flex items-center gap-1 text-[#202124]">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {item.rating || "—"}
                        </span>
                        <span>~{item.delivery_time_mins} mins</span>
                        {item.distance_km !== undefined && <span>{item.distance_km} km</span>}
                        <span>{item.cost_for_two || `Avg ${formatINR(item.avg_cost_for_one)}`}</span>
                      </div>

                      {item.sample_menu_items.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-gray-100 space-y-1.5">
                          <p className="text-[11px] font-semibold text-gray-600">Sample Menu:</p>
                          {item.sample_menu_items.map((m) => (
                            <div key={m.name} className="flex justify-between text-xs">
                              <span className="text-gray-700">{m.name}</span>
                              <span className="font-semibold">{formatINR(m.price)}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="mt-3 text-[11px] text-amber-800 bg-amber-50 p-2 rounded-lg">
                        {item.bulk_catering_note}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => loadMCPMenu(item.mcp_id, 1)}
                        disabled={mcpMenuLoading}
                        className="w-full py-2.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold"
                      >
                        {item.source_mode === "swiggy_mcp_live"
                          ? "View Live Menu (MCP)"
                          : "View Mock Menu"}
                      </button>
                      {item.source_mode === "swiggy_mcp_mock_adapter" && (
                        <button
                          type="button"
                          onClick={() => previewMCPCart(item)}
                          className="w-full py-2 rounded-xl border border-[#FC8019] text-[#FC8019] hover:bg-[#FFF4EC] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Preview Mock Small-Batch Cart
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {mcpMenu && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-gray-100 pb-3">
                  <div>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                        mcpMenu.source_mode === "swiggy_mcp_live"
                          ? "bg-emerald-50 text-[#1BA672]"
                          : "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {mcpMenu.source_label}
                    </span>
                    <h3 className="font-bold text-base text-[#202124] mt-1">
                      {mcpMenu.restaurant_name} — Menu (Page {mcpMenu.page})
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {mcpMenu.has_more && (
                      <button
                        type="button"
                        onClick={() => loadMCPMenu(mcpMenu.restaurant_id, mcpMenu.page + 1)}
                        className="px-3 py-1.5 rounded-lg bg-[#FFF4EC] text-[#FC8019] text-xs font-semibold"
                      >
                        Next Category Page →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMcpMenu(null)}
                      className="text-xs text-gray-500 hover:text-gray-800 px-2"
                    >
                      Close
                    </button>
                  </div>
                </div>

                {mcpMenu.categories.length === 0 ? (
                  <p className="text-xs text-gray-500">No menu categories returned.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {mcpMenu.categories.map((cat) => (
                      <div key={cat.title} className="p-3.5 rounded-xl bg-[#F7F7F7] space-y-2">
                        <h4 className="text-xs font-bold text-[#202124] uppercase">{cat.title}</h4>
                        <div className="space-y-1.5">
                          {cat.items.map((dish) => (
                            <div
                              key={dish.id}
                              className="flex items-start justify-between gap-2 text-xs bg-white p-2 rounded-lg border border-gray-100"
                            >
                              <div>
                                <p className="font-semibold text-[#202124]">
                                  {dish.name}{" "}
                                  <span className="text-[10px] font-normal text-gray-500">
                                    ({dish.is_veg ? "Veg" : "Non-Veg"}
                                    {!dish.in_stock ? " · Out of stock" : ""})
                                  </span>
                                </p>
                                {dish.description && (
                                  <p className="text-[11px] text-gray-500 line-clamp-1">
                                    {dish.description}
                                  </p>
                                )}
                              </div>
                              <span className="font-bold text-[#FC8019] shrink-0">
                                {dish.price !== null ? formatINR(dish.price) : "—"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {mcpLiveCart && (
              <div className="bg-white rounded-2xl border border-emerald-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#202124]">
                    Live Swiggy Food Cart (Read-Only)
                    {mcpLiveCart.restaurant_name ? ` — ${mcpLiveCart.restaurant_name}` : ""}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMcpLiveCart(null)}
                    className="text-xs text-gray-500 hover:text-gray-800"
                  >
                    Close
                  </button>
                </div>
                {mcpLiveCart.items.length === 0 ? (
                  <p className="text-xs text-gray-600">Your live Swiggy cart is currently empty.</p>
                ) : (
                  <>
                    {mcpLiveCart.items.map((i) => (
                      <div key={i.menu_item_id} className="flex justify-between text-xs">
                        <span>
                          {i.name} × {i.quantity}
                        </span>
                        <span className="font-semibold">{formatINR(i.final_price)}</span>
                      </div>
                    ))}
                    {mcpLiveCart.pricing && (
                      <div className="flex justify-between text-xs pt-2 border-t border-gray-100 font-bold">
                        <span>To Pay (Live Swiggy Cart)</span>
                        <span className="text-[#1BA672]">
                          {formatINR(mcpLiveCart.pricing.to_pay)}
                        </span>
                      </div>
                    )}
                  </>
                )}
                <p className="text-[11px] text-gray-500">{mcpLiveCart.read_only_notice}</p>
              </div>
            )}

            {mcpCartPreview && (
              <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#202124]">
                    Mock MCP Cart Preview: {mcpCartPreview.restaurant_name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMcpCartPreview(null)}
                    className="text-xs text-gray-500 hover:text-gray-800"
                  >
                    Close
                  </button>
                </div>
                {mcpCartPreview.items.map((i) => (
                  <div key={i.name} className="flex justify-between text-xs">
                    <span>
                      {i.name} × {i.qty}
                    </span>
                    <span className="font-semibold">{formatINR(i.line_total)}</span>
                  </div>
                ))}
                <div className="flex justify-between text-xs pt-2 border-t border-gray-100 font-bold">
                  <span>Estimated Total (incl. ₹{mcpCartPreview.delivery_fee_estimate} delivery)</span>
                  <span className="text-[#FC8019]">{formatINR(mcpCartPreview.total_estimate)}</span>
                </div>
                <p className="text-[11px] text-gray-500">{mcpCartPreview.limitation_notice}</p>
              </div>
            )}
          </div>
        ) : (
          /* Filters + Vendor Grid */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Sidebar Filters */}
            <aside className="lg:col-span-3 bg-white rounded-2xl border border-gray-200 p-4 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-sm text-[#202124]">Filters</h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-[#FC8019] hover:underline"
                >
                  Reset all
                </button>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                <input
                  type="search"
                  aria-label="Search vendors"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, cuisine, area..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 text-xs"
                />
              </div>

              <div>
                <label htmlFor="flt-price" className="block text-xs font-semibold text-gray-700 mb-1">
                  Max price per plate: {formatINR(maxPrice)}
                </label>
                <input
                  id="flt-price"
                  type="range"
                  min={85}
                  max={250}
                  step={5}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full accent-[#FC8019]"
                />
              </div>

              <div>
                <label htmlFor="flt-cuisine" className="block text-xs font-semibold text-gray-700 mb-1">
                  Cuisine
                </label>
                <select
                  id="flt-cuisine"
                  value={cuisine}
                  onChange={(e) => setCuisine(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-gray-300 text-xs"
                >
                  <option value="All">All Cuisines</option>
                  <option>North Indian</option>
                  <option>South Indian</option>
                  <option>Maharashtrian</option>
                  <option>Chinese</option>
                  <option>Multi-cuisine</option>
                  <option>Street food</option>
                  <option>Continental</option>
                  <option>Italian</option>
                </select>
              </div>

              <div className="space-y-2 text-xs">
                <p className="font-semibold text-gray-700">Dietary &amp; Services</p>
                {[
                  { label: "Pure Vegetarian", val: vegOnly, set: setVegOnly },
                  { label: "Jain Options Confirmed", val: jainOnly, set: setJainOnly },
                  { label: "Buffet Setup Available", val: buffetOnly, set: setBuffetOnly },
                  { label: "Serving Staff Available", val: staffOnly, set: setStaffOnly },
                  { label: "Verified Available Only", val: availableOnly, set: setAvailableOnly },
                ].map((f) => (
                  <label key={f.label} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={f.val}
                      onChange={(e) => f.set(e.target.checked)}
                      className="accent-[#FC8019]"
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="flt-cap" className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Min capacity
                  </label>
                  <input
                    id="flt-cap"
                    type="number"
                    min={0}
                    step={50}
                    value={minCapacity}
                    onChange={(e) => setMinCapacity(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="flt-moq" className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Max min-order
                  </label>
                  <input
                    id="flt-moq"
                    type="number"
                    min={20}
                    step={10}
                    value={maxMinOrder}
                    onChange={(e) => setMaxMinOrder(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="flt-rat" className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Min rating
                  </label>
                  <select
                    id="flt-rat"
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-xs"
                  >
                    <option value={0}>Any</option>
                    <option value={4.2}>4.2+</option>
                    <option value={4.5}>4.5+</option>
                    <option value={4.7}>4.7+</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="flt-dist" className="block text-[11px] font-semibold text-gray-700 mb-1">
                    Max distance (km)
                  </label>
                  <input
                    id="flt-dist"
                    type="number"
                    min={1}
                    max={30}
                    value={maxDistance}
                    onChange={(e) => setMaxDistance(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-gray-300 text-xs"
                  />
                </div>
              </div>
            </aside>

            {/* Results Area */}
            <div className="lg:col-span-9 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-2xl border border-gray-200 px-4 py-3">
                <p className="text-xs font-semibold text-gray-700">
                  Showing {filteredVendors.length} vendor{filteredVendors.length === 1 ? "" : "s"} ·
                  Package estimates for <span className="text-[#FC8019]">{targetAttendees} attendees</span>
                </p>
                <div className="flex items-center gap-2">
                  <label htmlFor="sort-vendors" className="text-xs text-gray-500">
                    Sort by:
                  </label>
                  <select
                    id="sort-vendors"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="px-3 py-1.5 rounded-xl border border-gray-300 text-xs font-medium"
                  >
                    <option value="recommended">Recommended</option>
                    <option value="nearest">Nearest to selected location</option>
                    <option value="lowest_price">Lowest price</option>
                    <option value="highest_rated">Highest rated</option>
                    <option value="best_budget">Best budget fit</option>
                    <option value="highest_capacity">Highest capacity</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-sm text-gray-500">
                  Loading vendors...
                </div>
              ) : filteredVendors.length === 0 ? (
                <div className="bg-white rounded-3xl border border-dashed border-gray-300 p-10 text-center space-y-3">
                  <h2 className="text-lg font-bold text-[#202124]">
                    No vendors match your current filters
                  </h2>
                  <p className="text-xs text-gray-600 max-w-md mx-auto">
                    Try relaxing your price per plate ceiling, expanding delivery distance, switching
                    cuisines, or ask our AI Food Planner for budget-friendly alternatives.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="px-4 py-2 rounded-xl bg-[#FC8019] text-white text-xs font-semibold"
                    >
                      Relax Filters
                    </button>
                    <Link
                      href="/ai-planner"
                      className="px-4 py-2 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FC8019]" />
                      Ask AI Planner
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {filteredVendors.map((v) => {
                    const isEventReady = v.listing_type === "event_ready_partner";
                    const estimatedTotal = v.price_per_plate_min * targetAttendees;
                    const isCompared = compareIds.includes(v.id);

                    return (
                      <article
                        key={v.id}
                        className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs hover:shadow-md transition flex flex-col"
                      >
                        <div className="relative h-48">
                          <img
                            src={v.image_url}
                            alt={v.business_name}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            {isEventReady ? (
                              <span className="px-2.5 py-1 rounded-full bg-[#1BA672] text-white text-[11px] font-semibold shadow">
                                Event-Ready Partner
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-full bg-[#202124]/90 text-white text-[11px] font-semibold shadow">
                                Swiggy Discovery Listing
                              </span>
                            )}
                            <span
                              className={`px-2 py-1 rounded-full text-[11px] font-semibold shadow ${
                                v.availability_status === "available"
                                  ? "bg-white text-[#1BA672]"
                                  : v.availability_status === "limited"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {v.availability_status === "available"
                                ? "Available (Demo)"
                                : v.availability_status === "limited"
                                  ? "Limited Slots"
                                  : "Unverified Capacity"}
                            </span>
                          </div>
                          <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 text-xs font-bold text-[#202124] flex items-center gap-1 shadow">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {v.rating} ({v.review_count})
                          </div>
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h2 className="font-bold text-base text-[#202124]">
                                  {v.business_name}
                                </h2>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  {v.cuisines.join(" · ")}
                                </p>
                              </div>
                            </div>

                            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                              <div className="p-2.5 rounded-xl bg-[#FFF4EC]">
                                <span className="text-[11px] text-gray-600 block">
                                  Starting Price / Plate
                                </span>
                                <strong className="text-sm text-[#FC8019]">
                                  {formatINR(v.price_per_plate_min)}
                                </strong>
                              </div>
                              <div className="p-2.5 rounded-xl bg-[#F7F7F7]">
                                <span className="text-[11px] text-gray-600 block">
                                  Est. Total ({targetAttendees} pax)
                                </span>
                                <strong className="text-sm text-[#202124]">
                                  {formatINR(estimatedTotal)}
                                </strong>
                              </div>
                            </div>

                            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
                              <span className="flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-[#FC8019]" />
                                Min {v.minimum_order} · Max {v.maximum_capacity} pax
                              </span>
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#FC8019]" />
                                {getDistanceKm(v)} km from campus · {v.location}
                              </span>
                            </div>

                            <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px]">
                              {v.dietary_options.map((d) => (
                                <span
                                  key={d}
                                  className="px-2 py-0.5 rounded-md bg-emerald-50 text-[#1BA672] font-medium"
                                >
                                  {d}
                                </span>
                              ))}
                              {v.buffet_setup_available && (
                                <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                                  Buffet Setup
                                </span>
                              )}
                              {v.serving_staff_available && (
                                <span className="px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                                  Serving Staff
                                </span>
                              )}
                            </div>

                            {!isEventReady && (
                              <p className="mt-2.5 text-[11px] text-gray-500 flex items-start gap-1">
                                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-gray-400" />
                                Ordinary discovery listing — bulk event capacity &amp; catering services are
                                not verified.
                              </p>
                            )}
                          </div>

                          <div className="pt-3 border-t border-gray-100 flex flex-wrap gap-2">
                            <Link
                              href={`/vendors/${v.id}`}
                              className="flex-1 text-center py-2 px-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white text-xs font-semibold transition"
                            >
                              View Details
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleShortlist(v.id)}
                              className="px-3 py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-semibold text-gray-700 inline-flex items-center gap-1"
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                              Shortlist
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCompare(v.id)}
                              className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 ${
                                isCompared
                                  ? "border-[#1BA672] bg-emerald-50 text-[#1BA672]"
                                  : "border-gray-200 text-gray-700 hover:bg-gray-50"
                              }`}
                            >
                              {isCompared ? <CheckCircle2 className="w-3.5 h-3.5" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
                              {isCompared ? "Comparing" : "Compare"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setQuoteVendor(v)}
                              className="w-full py-2 rounded-xl bg-[#FFF4EC] hover:bg-orange-100 text-[#FC8019] text-xs font-semibold transition"
                            >
                              Request Custom Quotation
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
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
      />
    </AppShell>
  );
}

export default function VendorsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-gray-500">Loading vendors...</div>}>
      <VendorsContent />
    </Suspense>
  );
}
