"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookmarkCheck,
  Building2,
  CalendarDays,
  ChevronDown,
  ConciergeBell,
  FileText,
  GitCompareArrows,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  PackageCheck,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { useApp } from "./AppProvider";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/events", label: "My Events", icon: CalendarDays },
  { href: "/create-event", label: "Create Event", icon: PlusCircle },
  { href: "/vendors", label: "Discover Vendors", icon: Store },
  { href: "/ai-planner", label: "AI Food Planner", icon: Sparkles },
  { href: "/shortlist", label: "Shortlisted Vendors", icon: BookmarkCheck },
  { href: "/quotations", label: "Quotations", icon: FileText },
  { href: "/bookings", label: "My Bookings", icon: PackageCheck },
  { href: "/services", label: "Additional Services", icon: ConciergeBell },
  { href: "/help", label: "Help & Support", icon: HelpCircle },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    loadingUser,
    refreshUser,
    notifications,
    refreshNotifications,
    compareIds,
    resetDemoMode,
    addToast,
  } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  async function handleMarkAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    await refreshNotifications();
  }

  async function handleDemoSwitch(mode: "student" | "admin") {
    const res = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode }),
    });
    if (res.ok) {
      await refreshUser();
      setProfileOpen(false);
      addToast(
        mode === "admin" ? "Switched to Demo Admin view" : "Switched to Student Organiser view",
        "success"
      );
      if (mode === "admin") router.push("/admin");
      else if (pathname === "/admin") router.push("/dashboard");
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    await refreshUser();
    setProfileOpen(false);
    router.push("/login");
  }

  if (loadingUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F7F7]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FC8019] flex items-center justify-center text-white font-bold text-lg animate-pulse">
            S
          </div>
          <p className="text-sm text-gray-600 font-medium">Loading Swiggy Party Mode...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F7F7] px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#FC8019] text-white flex items-center justify-center font-bold text-xl mb-4">
            P
          </div>
          <h1 className="text-xl font-bold text-[#202124]">Sign in to Swiggy Party Mode</h1>
          <p className="text-sm text-gray-600 mt-2">
            Explore the prototype instantly with Demo Student Access or sign in with your committee account.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <button
              type="button"
              onClick={() => handleDemoSwitch("student")}
              className="w-full py-3 px-4 rounded-xl bg-[#FC8019] hover:bg-[#E56D0C] text-white font-semibold text-sm transition"
            >
              Enter Demo as Student Organiser
            </button>
            <Link
              href="/login"
              className="w-full py-3 px-4 rounded-xl border border-gray-300 hover:bg-gray-50 text-[#202124] font-semibold text-sm transition"
            >
              Go to Login / Register
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col">
      {/* Prototype Banner */}
      <div className="bg-[#202124] text-white text-xs py-1.5 px-4 flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2 py-0.5 rounded bg-[#FC8019] text-white font-semibold text-[11px]">
            PROTOTYPE
          </span>
          <span className="text-gray-200">
            Swiggy Party Mode Competition Prototype — Simulated catering quotations, payments &amp; tracking are clearly labelled.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/demo-mode"
            className="inline-flex items-center gap-1 text-[#FC8019] hover:underline font-medium"
          >
            <Trophy className="w-3.5 h-3.5" />
            Competition Demo Walkthrough
          </Link>
          <button
            type="button"
            onClick={async () => {
              const ok = await resetDemoMode();
              if (ok) router.push("/demo-mode");
            }}
            className="inline-flex items-center gap-1 text-gray-300 hover:text-white font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 lg:px-6 h-16 flex items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-gray-700 hover:bg-gray-100"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FC8019] text-white flex items-center justify-center font-bold text-lg shadow-sm">
              S
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-heading font-bold text-base sm:text-lg text-[#202124] leading-none">
                  Swiggy <span className="text-[#FC8019]">Party Mode</span>
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-gray-500 mt-0.5">
                One Event. One Platform. Every Food Arrangement Sorted.
              </p>
            </div>
          </Link>

          <div className="hidden xl:flex items-center gap-1.5 ml-4 px-3 py-1.5 rounded-full bg-[#FFF4EC] border border-orange-200 text-xs font-medium text-[#202124]">
            <Building2 className="w-3.5 h-3.5 text-[#FC8019]" />
            <span>{user.college}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/compare"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#FC8019] hover:bg-[#FFF4EC] text-xs font-semibold text-[#202124] transition"
          >
            <GitCompareArrows className="w-4 h-4 text-[#FC8019]" />
            <span className="hidden sm:inline">Compare</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#FC8019] text-white text-[11px]">
              {compareIds.length}
            </span>
          </Link>

          <Link
            href="/help"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-100"
          >
            <HelpCircle className="w-4 h-4" />
            Help
          </Link>

          {/* Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setProfileOpen(false);
              }}
              className="relative p-2 rounded-lg text-gray-700 hover:bg-gray-100 transition"
              aria-label={`Notifications (${unreadCount} unread)`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FC8019] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-200 z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                  <span className="font-semibold text-sm text-[#202124]">Notification Centre</span>
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="text-xs font-semibold text-[#FC8019] hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-sm text-gray-500 text-center">No notifications yet.</p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.link || "/dashboard"}
                        onClick={() => setNotifOpen(false)}
                        className={`block px-4 py-3 hover:bg-gray-50 transition ${
                          !n.is_read ? "bg-[#FFF4EC]/60" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-semibold text-[#202124]">{n.title}</p>
                          {!n.is_read && (
                            <span className="w-2 h-2 rounded-full bg-[#FC8019] mt-1 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5 line-clamp-2">{n.message}</p>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((o) => !o);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 transition"
            >
              <div className="w-7 h-7 rounded-lg bg-[#FC8019] text-white font-bold text-xs flex items-center justify-center">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-[#202124] leading-tight">{user.name}</p>
                <p className="text-[10px] text-gray-500 capitalize">
                  {user.role.replace("_", " ")}
                </p>
              </div>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-gray-200 z-40 py-2">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-sm font-semibold text-[#202124]">{user.name}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                  <p className="text-[11px] text-[#FC8019] font-medium mt-0.5">
                    {user.committee_name} · {user.college}
                  </p>
                </div>
                <div className="py-1">
                  <button
                    type="button"
                    onClick={() => handleDemoSwitch("student")}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <UserCheck className="w-4 h-4 text-[#FC8019]" />
                    Switch to Demo Student View
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDemoSwitch("admin")}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    Switch to Demo Admin Panel
                  </button>
                  <Link
                    href="/demo-mode"
                    onClick={() => setProfileOpen(false)}
                    className="w-full px-4 py-2 text-left text-xs font-medium text-gray-700 hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Trophy className="w-4 h-4 text-amber-500" />
                    Competition Demo Mode
                  </Link>
                </div>
                <div className="border-t border-gray-100 pt-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut className="w-4 h-4" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Persistent Sidebar */}
        <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-gray-200 flex-col justify-between p-4 no-print">
          <nav aria-label="Primary Sidebar" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    active
                      ? "bg-[#FFF4EC] text-[#FC8019] font-semibold"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? "text-[#FC8019]" : "text-gray-500"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <div className="pt-3 mt-3 border-t border-gray-100 space-y-1">
              <Link
                href="/compare"
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname === "/compare"
                    ? "bg-[#FFF4EC] text-[#FC8019] font-semibold"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <GitCompareArrows className="w-4 h-4 text-gray-500" />
                  Compare Vendors
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-gray-700">
                  {compareIds.length}
                </span>
              </Link>
              <Link
                href="/demo-mode"
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  pathname === "/demo-mode"
                    ? "bg-[#FFF4EC] text-[#FC8019] font-semibold"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>Competition Demo</span>
              </Link>
              {user.role === "admin" && (
                <Link
                  href="/admin"
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                    pathname === "/admin"
                      ? "bg-[#FFF4EC] text-[#FC8019] font-semibold"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Admin Dashboard</span>
                </Link>
              )}
            </div>
          </nav>

          <div className="mt-6 p-3.5 rounded-2xl bg-[#FFF4EC] border border-orange-200">
            <p className="text-xs font-semibold text-[#202124]">Need quick event menu help?</p>
            <p className="text-[11px] text-gray-600 mt-1">
              Let Party Mode AI calculate quantities and match Event-Ready Partners to your budget.
            </p>
            <Link
              href="/ai-planner"
              className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#FC8019] hover:underline"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Open AI Planner →
            </Link>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative w-72 max-w-[85vw] bg-white h-full p-4 overflow-y-auto shadow-2xl z-10">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-100">
                <span className="font-heading font-bold text-base text-[#202124]">
                  Swiggy <span className="text-[#FC8019]">Party Mode</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-2 rounded-lg text-gray-500 hover:bg-gray-100"
                  aria-label="Close navigation menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium ${
                        active ? "bg-[#FFF4EC] text-[#FC8019] font-semibold" : "text-gray-700"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
                <Link
                  href="/compare"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-700"
                >
                  <GitCompareArrows className="w-4 h-4" />
                  <span>Compare Vendors ({compareIds.length})</span>
                </Link>
                <Link
                  href="/demo-mode"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-700"
                >
                  <Trophy className="w-4 h-4 text-amber-500" />
                  <span>Competition Demo Mode</span>
                </Link>
                {user.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-700"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Dashboard</span>
                  </Link>
                )}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Content Area */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-gray-200 grid grid-cols-5 h-16 no-print"
      >
        {[
          { href: "/dashboard", label: "Home", icon: LayoutDashboard },
          { href: "/create-event", label: "Create", icon: PlusCircle },
          { href: "/vendors", label: "Vendors", icon: Store },
          { href: "/ai-planner", label: "AI Plan", icon: Sparkles },
          { href: "/bookings", label: "Bookings", icon: PackageCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = pathname === tab.href;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
                active ? "text-[#FC8019]" : "text-gray-600"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
