"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck, Sparkles, Store, Trophy } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function HomePage() {
  const { user, loadingUser, refreshUser, addToast, resetDemoMode } = useApp();
  const router = useRouter();

  useEffect(() => {
    if (!loadingUser && user) {
      router.replace("/dashboard");
    }
  }, [loadingUser, user, router]);

  async function enterDemo(mode: "student" | "admin", goDemo = false) {
    if (goDemo) {
      const ok = await resetDemoMode();
      if (ok) router.push("/demo-mode");
      return;
    }
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    if (res.ok) {
      await refreshUser();
      addToast("Signed in with Demo Access", "success");
      router.push(mode === "admin" ? "/admin" : "/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
      <header className="bg-white border-b border-gray-200 px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center font-bold text-lg">
            S
          </div>
          <div>
            <span className="font-heading font-bold text-lg text-[#202124]">
              Swiggy <span className="text-[#FC8019]">Party Mode</span>
            </span>
            <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-[#FFF4EC] text-[#FC8019] font-semibold">
              Prototype
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl text-sm font-semibold text-[#202124] hover:bg-gray-100"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[#FC8019] hover:bg-[#E56D0C] text-white"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF4EC] border border-orange-200 text-xs font-semibold text-[#FC8019]">
              <Sparkles className="w-4 h-4" />
              Built for College Committees &amp; Campus Events (20–500 Attendees)
            </div>
            <h1 className="font-heading text-3xl sm:text-5xl font-bold text-[#202124] leading-tight">
              One Event. One Platform.{" "}
              <span className="text-[#FC8019]">Every Food Arrangement Sorted.</span>
            </h1>
            <p className="text-base sm:text-lg text-gray-600 max-w-2xl">
              Swiggy Party Mode brings AI-assisted bulk meal planning, verified event-ready caterers,
              side-by-side package comparisons, custom quotations, and bulk order tracking into one
              campus-ready workflow.
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => enterDemo("student", false)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white font-semibold text-sm shadow-sm transition"
              >
                Explore Demo as Student Organiser
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => enterDemo("student", true)}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#202124] hover:bg-black text-white font-semibold text-sm transition"
              >
                <Trophy className="w-4 h-4 text-[#FC8019]" />
                Competition Demo Mode
              </button>
              <button
                type="button"
                onClick={() => enterDemo("admin", false)}
                className="inline-flex items-center gap-2 px-4 py-3.5 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-[#202124] font-semibold text-sm transition"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Demo Admin View
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4">
              {[
                {
                  icon: Sparkles,
                  title: "AI Food Planner",
                  desc: "Turns budget & Jain/veg headcount into portioned menu plans.",
                },
                {
                  icon: Store,
                  title: "Event-Ready Partners",
                  desc: "Compare verified bulk capacities, buffet setup & staff.",
                },
                {
                  icon: CheckCircle2,
                  title: "Quotes to Delivery",
                  desc: "Custom quotations, tasting requests & stage-by-stage tracking.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div
                    key={feat.title}
                    className="bg-white p-4 rounded-2xl border border-gray-200 shadow-xs"
                  >
                    <Icon className="w-5 h-5 text-[#FC8019] mb-2" />
                    <h2 className="text-sm font-bold text-[#202124]">{feat.title}</h2>
                    <p className="text-xs text-gray-600 mt-1">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl border border-gray-200 shadow-lg overflow-hidden">
              <img
                src="/images/hero-feast.jpg"
                alt="Campus catering buffet setup with paneer curry, pulao and naan"
                className="w-full h-64 object-cover"
              />
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-[#1BA672]">
                    Ready for Evaluator Demo
                  </span>
                  <span className="text-xs text-gray-500">NMIMS MPSTME · Mumbai</span>
                </div>
                <h2 className="text-lg font-bold text-[#202124]">
                  Adappt (250 Pax · ₹30,000)
                </h2>
                <p className="text-xs text-gray-600">
                  Pre-loaded with 10 demo vendors, 3 sample college events, Swiggy MCP discovery adapter,
                  and full end-to-end bulk booking simulation.
                </p>
                <p className="text-[11px] text-gray-500 pt-1 border-t border-gray-100">
                  Note: Prototype demonstration — fictional vendors, simulated quotes, and simulated payments
                  are clearly labelled throughout.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
