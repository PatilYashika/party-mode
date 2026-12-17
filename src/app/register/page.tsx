"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/components/AppProvider";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, addToast } = useApp();

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    college: "",
    college_location: "",
    department: "",
    year_of_study: "Third Year (TY)",
    committee_name: "",
    role: "student_organiser",
    password: "",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(key: string, val: string) {
    setForm((prev) => ({ ...prev, [key]: val }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Registration failed");
        return;
      }
      await refreshUser();
      addToast("Account created! Welcome to Swiggy Party Mode.", "success");
      router.push("/dashboard");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center font-bold text-lg">
              S
            </div>
            <span className="font-heading font-bold text-lg text-[#202124]">
              Swiggy <span className="text-[#FC8019]">Party Mode</span>
            </span>
          </Link>
          <Link href="/login" className="text-xs font-semibold text-[#FC8019] hover:underline">
            Already registered? Sign In
          </Link>
        </div>

        <h1 className="text-2xl font-bold text-[#202124] mt-6">Create Organiser Account</h1>
        <p className="text-sm text-gray-600 mt-1">
          Register your college committee or student organising team to plan campus food arrangements.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-gray-700 mb-1">
                Full name *
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                required
                value={form.name}
                onChange={(e) => update("name", e.target.value)}
                placeholder="e.g. Riya Deshmukh"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-gray-700 mb-1">
                Email address *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => update("email", e.target.value)}
                placeholder="riya@college.edu.in"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-gray-700 mb-1">
                Phone number *
              </label>
              <input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                required
                value={form.phone}
                onChange={(e) => update("phone", e.target.value)}
                placeholder="+91 98200 12345"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-role" className="block text-xs font-semibold text-gray-700 mb-1">
                Organiser role *
              </label>
              <select
                id="reg-role"
                value={form.role}
                onChange={(e) => update("role", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              >
                <option value="student_organiser">Student organiser</option>
                <option value="committee_member">College committee member</option>
                <option value="event_coordinator">Event coordinator</option>
              </select>
            </div>
            <div>
              <label htmlFor="reg-college" className="block text-xs font-semibold text-gray-700 mb-1">
                College name *
              </label>
              <input
                id="reg-college"
                type="text"
                required
                value={form.college}
                onChange={(e) => update("college", e.target.value)}
                placeholder="e.g. VJTI Mumbai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-loc" className="block text-xs font-semibold text-gray-700 mb-1">
                College location *
              </label>
              <input
                id="reg-loc"
                type="text"
                required
                value={form.college_location}
                onChange={(e) => update("college_location", e.target.value)}
                placeholder="e.g. Matunga East, Mumbai"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-dept" className="block text-xs font-semibold text-gray-700 mb-1">
                Department *
              </label>
              <input
                id="reg-dept"
                type="text"
                required
                value={form.department}
                onChange={(e) => update("department", e.target.value)}
                placeholder="e.g. Computer Engineering"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-year" className="block text-xs font-semibold text-gray-700 mb-1">
                Year of study *
              </label>
              <select
                id="reg-year"
                value={form.year_of_study}
                onChange={(e) => update("year_of_study", e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              >
                <option>First Year (FY)</option>
                <option>Second Year (SY)</option>
                <option>Third Year (TY)</option>
                <option>Final Year (B.Tech / Degree)</option>
                <option>Postgraduate / Faculty Advisor</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="reg-committee" className="block text-xs font-semibold text-gray-700 mb-1">
                Committee or club name *
              </label>
              <input
                id="reg-committee"
                type="text"
                required
                value={form.committee_name}
                onChange={(e) => update("committee_name", e.target.value)}
                placeholder="e.g. Cultural Council / IEEE Student Branch"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
            <div>
              <label htmlFor="reg-pass" className="block text-xs font-semibold text-gray-700 mb-1">
                Password (min 6 characters) *
              </label>
              <input
                id="reg-pass"
                type="password"
                autoComplete="new-password"
                minLength={6}
                required
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                placeholder="Create a secure password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] disabled:opacity-60 text-white font-semibold text-sm transition"
          >
            {submitting ? "Creating account..." : "Create Account & Enter Party Mode"}
          </button>
        </form>
      </div>
    </div>
  );
}
