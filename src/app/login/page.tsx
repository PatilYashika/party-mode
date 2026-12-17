"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, addToast, resetDemoMode } = useApp();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotSent, setForgotSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string; user?: { role: string } };
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      await refreshUser();
      addToast("Welcome back to Swiggy Party Mode!", "success");
      router.push(data.user?.role === "admin" ? "/admin" : "/dashboard");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemo(mode: "student" | "admin", competition = false) {
    if (competition) {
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
      addToast(
        mode === "admin" ? "Signed in as Demo Admin" : "Signed in as Aarav Mehta (Demo Student)",
        "success"
      );
      router.push(mode === "admin" ? "/admin" : "/dashboard");
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col justify-center py-10 px-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-3xl shadow-sm border border-gray-200 p-8">
        <Link href="/" className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center font-bold text-lg">
            S
          </div>
          <div>
            <p className="font-heading font-bold text-lg text-[#202124] leading-none">
              Swiggy <span className="text-[#FC8019]">Party Mode</span>
            </p>
            <p className="text-[11px] text-gray-500 mt-0.5">
              One Event. One Platform. Every Food Arrangement Sorted.
            </p>
          </div>
        </Link>

        <h1 className="text-2xl font-bold text-[#202124]">Organiser Sign In</h1>
        <p className="text-sm text-gray-600 mt-1">
          Sign in to manage college events, quotations, and bulk food bookings.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {forgotSent && (
          <div
            role="status"
            className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800"
          >
            Password reset is simulated in this prototype. Use the Demo Access buttons below (when demo
            mode is enabled) or create a new committee account.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-gray-700 mb-1">
              Email address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@college.edu.in"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="block text-xs font-semibold text-gray-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotSent(true)}
                className="text-xs font-semibold text-[#FC8019] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                id="login-password"
                name="password"
                type={showPass ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-gray-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPass((s) => !s)}
                aria-pressed={showPass}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute right-3 top-3 text-gray-500 hover:text-gray-800"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] disabled:opacity-60 text-white font-semibold text-sm transition"
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-gray-200 space-y-2.5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">
            Instant Evaluator Demo Access
          </p>
          <button
            type="button"
            onClick={() => handleDemo("student")}
            className="w-full py-2.5 px-4 rounded-xl bg-[#FFF4EC] border border-orange-200 hover:bg-orange-100 text-[#202124] font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-4 h-4 text-[#FC8019]" />
            Demo Access: Student Organiser (Aarav · NMIMS MPSTME)
          </button>
          <button
            type="button"
            onClick={() => handleDemo("student", true)}
            className="w-full py-2.5 px-4 rounded-xl bg-[#202124] hover:bg-black text-white font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <Trophy className="w-4 h-4 text-[#FC8019]" />
            Launch Competition Demo Walkthrough
          </button>
          <button
            type="button"
            onClick={() => handleDemo("admin")}
            className="w-full py-2.5 px-4 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-700 font-semibold text-xs flex items-center justify-center gap-2 transition"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            Demo Access: Platform Admin
          </button>
        </div>

        <p className="mt-6 text-center text-xs text-gray-600">
          New committee or student organiser?{" "}
          <Link href="/register" className="font-semibold text-[#FC8019] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
