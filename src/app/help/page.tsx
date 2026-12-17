"use client";

import React from "react";
import Link from "next/link";
import { HelpCircle, Info, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";

export default function HelpPage() {
  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#202124] flex items-center gap-2">
            <HelpCircle className="w-6 h-6 text-[#FC8019]" />
            Help, Prototype Transparency &amp; Support
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Learn how Swiggy Party Mode works, what is simulated in this prototype, and how Swiggy MCP fits in.
          </p>
        </div>

        <section className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#202124] flex items-center gap-2">
            <Info className="w-5 h-5 text-[#FC8019]" />
            Prototype Capabilities vs Live Swiggy Integration
          </h2>
          <div className="table-wrapper" role="region" aria-label="Capability breakdown" tabIndex={0}>
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500">
                  <th className="py-2.5 pr-4">Feature Area</th>
                  <th className="py-2.5 pr-4">Prototype Implementation</th>
                  <th className="py-2.5">Transparency Label</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                <tr>
                  <td className="py-3 pr-4 font-semibold">Event Planning &amp; AI Food Planner</td>
                  <td className="py-3 pr-4">
                    SQLite-persisted 7-step brief + LLM / deterministic demo engine
                  </td>
                  <td className="py-3 text-[#FC8019] font-semibold">
                    Estimates until confirmed by vendor
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Swiggy MCP Restaurant Discovery</td>
                  <td className="py-3 pr-4">
                    Server-side MCP adapter (live when configured, mock fallback otherwise)
                  </td>
                  <td className="py-3 text-blue-700 font-semibold">
                    Standard restaurant menus only (no bulk capacity)
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Event-Ready Bulk Partners</td>
                  <td className="py-3 pr-4">
                    10 fictional seeded campus caterers with packages &amp; Jain support
                  </td>
                  <td className="py-3 text-amber-700 font-semibold">
                    Clearly labelled Fictional Demo Vendors
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-semibold">Quotations, Payments &amp; Tracking</td>
                  <td className="py-3 pr-4">
                    Full persistent quotation, UPI/card/terms checkout &amp; 7-stage tracker
                  </td>
                  <td className="py-3 text-amber-700 font-semibold">
                    Simulated Demo Workflow (no real charge)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#202124]">Quick FAQ for College Organisers</h2>
          <div className="space-y-3 text-xs text-gray-700">
            <div className="p-4 rounded-2xl bg-[#F7F7F7]">
              <p className="font-bold text-[#202124]">
                How does Jain meal separation work for cultural festivals?
              </p>
              <p className="mt-1">
                Specify your exact Jain headcount in Step 3 of Create Event. Both the AI Food Planner
                and Event-Ready Partner quotes calculate separate no-onion, no-garlic meal batches.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-[#F7F7F7]">
              <p className="font-bold text-[#202124]">
                Can evaluators reset the demo scenario between judges?
              </p>
              <p className="mt-1">
                Yes! Visit Competition Demo Mode or click &quot;Reset Demo&quot; in the top bar to restore
                the baseline dataset cleanly.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/demo-mode"
              className="px-4 py-2.5 rounded-xl bg-[#FC8019] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Trophy className="w-4 h-4" />
              Open Competition Demo Mode
            </Link>
            <Link
              href="/ai-planner"
              className="px-4 py-2.5 rounded-xl bg-[#FFF4EC] text-[#FC8019] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Launch AI Food Planner
            </Link>
            <Link
              href="/admin"
              className="px-4 py-2.5 rounded-xl border border-gray-300 text-xs font-semibold text-gray-700 inline-flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Admin Console
            </Link>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
