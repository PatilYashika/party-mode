"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AppNotification, User } from "@/lib/types";

interface ToastItem {
  id: string;
  title: string;
  message?: string;
  type: "success" | "error" | "info";
}

interface AppContextValue {
  user: User | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  notifications: AppNotification[];
  refreshNotifications: () => Promise<void>;
  compareIds: string[];
  toggleCompare: (vendorId: string) => void;
  clearCompare: () => void;
  addToast: (title: string, type?: ToastItem["type"], message?: string) => void;
  resetDemoMode: () => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([
    "vendor-annapurna",
    "vendor-sattvic",
    "vendor-sahyadri",
  ]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback(
    (title: string, type: ToastItem["type"] = "info", message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { notifications: AppNotification[] };
        setNotifications(data.notifications || []);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: User | null };
        setUser(data.user);
        if (data.user) {
          refreshNotifications();
        } else {
          setNotifications([]);
        }
      }
    } finally {
      setLoadingUser(false);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    void refreshUser();
    queueMicrotask(() => {
      const savedCompare =
        typeof window !== "undefined" ? window.localStorage.getItem("spm_compare_ids") : null;
      if (savedCompare) {
        try {
          const parsed = JSON.parse(savedCompare) as string[];
          if (Array.isArray(parsed) && parsed.length > 0) setCompareIds(parsed);
        } catch {
          // ignore
        }
      }
    });
  }, [refreshUser]);

  const toggleCompare = useCallback(
    (vendorId: string) => {
      setCompareIds((prev) => {
        let next: string[];
        if (prev.includes(vendorId)) {
          next = prev.filter((id) => id !== vendorId);
          addToast("Removed from comparison", "info");
        } else {
          if (prev.length >= 4) {
            addToast("Maximum 4 vendors can be compared at once", "error");
            return prev;
          }
          next = [...prev, vendorId];
          addToast("Added to vendor comparison", "success");
        }
        if (typeof window !== "undefined") {
          window.localStorage.setItem("spm_compare_ids", JSON.stringify(next));
        }
        return next;
      });
    },
    [addToast]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("spm_compare_ids", JSON.stringify([]));
    }
  }, []);

  const resetDemoMode = useCallback(async () => {
    const res = await fetch("/api/demo/reset", { method: "POST" });
    if (res.ok) {
      setCompareIds(["vendor-annapurna", "vendor-sattvic", "vendor-sahyadri"]);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "spm_compare_ids",
          JSON.stringify(["vendor-annapurna", "vendor-sattvic", "vendor-sahyadri"])
        );
      }
      await refreshUser();
      addToast("Competition Demo Mode reset cleanly", "success");
      return true;
    }
    addToast("Failed to reset demo environment", "error");
    return false;
  }, [addToast, refreshUser]);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingUser,
        refreshUser,
        setUser,
        notifications,
        refreshNotifications,
        compareIds,
        toggleCompare,
        clearCompare,
        addToast,
        resetDemoMode,
      }}
    >
      {children}
      {/* Accessible live-region toast stack */}
      <div
        role="region"
        aria-label="Notifications"
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-3 shadow-lg bg-white flex items-start justify-between gap-3 transition-all ${
              t.type === "success"
                ? "border-emerald-200"
                : t.type === "error"
                  ? "border-red-200"
                  : "border-orange-200"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span
                className={`mt-1 h-2.5 w-2.5 rounded-full shrink-0 ${
                  t.type === "success"
                    ? "bg-[#1BA672]"
                    : t.type === "error"
                      ? "bg-red-500"
                      : "bg-[#FC8019]"
                }`}
              />
              <div>
                <p className="text-sm font-semibold text-[#202124]">{t.title}</p>
                {t.message && <p className="text-xs text-gray-600 mt-0.5">{t.message}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-xs text-gray-400 hover:text-gray-700 px-1"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
