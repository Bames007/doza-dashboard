// app/center/dashboard/components/CenterIncomingWidget.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bell,
  ShoppingBag,
  Calendar,
  FlaskConical,
  ChevronRight,
  Clock,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { useDashboard } from "../DashboardContext";
import { bebasNeue, poppins } from "@/app/constants/constants";

interface IncomingItem {
  id: string;
  source: "order" | "appointment" | "test";
  title: string;
  patientName: string;
  status: string;
  createdAt: string;
  viewedAt?: string | null;
  medication?: string;
  testName?: string;
}

const iconFor = (source: string) => {
  if (source === "order") return ShoppingBag;
  if (source === "appointment") return Calendar;
  return FlaskConical;
};

const chipFor = (source: string) => {
  if (source === "order")
    return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (source === "appointment")
    return "bg-blue-50 text-blue-700 border-blue-200";
  return "bg-amber-50 text-amber-700 border-amber-200";
};

function relativeTime(iso: string) {
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "short" });
}

export function CenterIncomingWidget() {
  const { center, user } = useDashboard();
  const [items, setItems] = useState<IncomingItem[]>([]);
  const [pending, setPending] = useState(0);
  const [loading, setLoading] = useState(true);

  const centerId = center?.id;
  const userId = user?.id;
  // Role gate — super_admin and admin both manage requests.
  const canSee = ["admin", "super_admin", "owner"].includes(
    (user as any)?.role || "",
  );

  useEffect(() => {
    if (!centerId || !userId || !canSee) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch(`/api/centers/${centerId}/doza-requests`, {
          headers: { "x-user-id": userId },
          credentials: "include",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const all: IncomingItem[] = data.data || [];
        const pendingItems = all.filter(
          (r: any) =>
            !r.viewedAt && r.status !== "completed" && r.status !== "cancelled",
        );
        setPending(pendingItems.length);
        setItems(pendingItems.slice(0, 3));
      } catch {
        // silent — widget simply doesn't render
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    const interval = setInterval(load, 30_000); // refresh every 30s
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [centerId, userId, canSee]);

  if (!canSee || loading || items.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "mb-6 bg-white rounded-2xl border border-amber-200 shadow-sm overflow-hidden",
        poppins.className,
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-amber-50 to-amber-50/30 border-b border-amber-100">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4 text-amber-700" />
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white tabular-nums">
              {pending}
            </span>
          </div>
          <div className="min-w-0">
            <h3
              className={cn(
                "text-sm font-bold text-slate-900 leading-tight",
                bebasNeue.className,
              )}
            >
              {pending} new incoming {pending === 1 ? "request" : "requests"}
            </h3>
            <p className="text-[10px] text-slate-500">
              Doza users waiting for your response
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/doza-requests"
          className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 hover:text-emerald-800 shrink-0"
        >
          View all
          <ChevronRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Items */}
      <div className="divide-y divide-slate-100">
        <AnimatePresence initial={false}>
          {items.map((item) => {
            const Icon = iconFor(item.source);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 transition-colors"
              >
                <div
                  className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border",
                    chipFor(item.source),
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {item.patientName} · {item.title}
                  </p>
                  <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                    <Clock className="w-2.5 h-2.5" />
                    {relativeTime(item.createdAt)}
                  </p>
                </div>
                <span
                  className={cn(
                    "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0",
                    chipFor(item.source),
                  )}
                >
                  {item.source}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.section>
  );
}
