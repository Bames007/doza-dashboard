// app/center/dashboard/dashboards/components/DashboardPageHeader.tsx
"use client";

import { RefreshCw } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

export function DashboardPageHeader({
  eyebrow,
  title,
  subtitle,
  onRefresh,
  refreshing,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
}) {
  return (
    <header className="pt-1 lg:pt-2">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[10px] md:text-[11px] font-bold text-emerald-600 uppercase tracking-[0.15em] truncate">
              {eyebrow}
            </span>
          </div>
          <h1
            className={cn(
              "text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight",
              poppins.className,
            )}
          >
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {new Date().toLocaleDateString(undefined, {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
            {subtitle ? ` · ${subtitle}` : ""}
          </p>
        </div>
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-11 px-4 bg-white border border-slate-200 rounded-xl shadow-xs hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-60"
            aria-label="Refresh"
          >
            <RefreshCw
              className={cn(
                "w-3.5 h-3.5 text-slate-600",
                refreshing && "animate-spin",
              )}
            />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
              Refresh
            </span>
          </button>
        )}
      </div>
    </header>
  );
}

export function StatChip({
  icon: Icon,
  label,
  value,
  tone = "slate",
}: {
  icon: any;
  label: string;
  value: string;
  tone?: "emerald" | "rose" | "slate" | "amber" | "blue";
}) {
  const tones = {
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-800",
    rose: "bg-rose-50 border-rose-200 text-rose-800",
    amber: "bg-amber-50 border-amber-200 text-amber-800",
    blue: "bg-blue-50 border-blue-200 text-blue-800",
    slate: "bg-white border-slate-200 text-slate-700",
  } as const;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3.5 py-2 rounded-full border whitespace-nowrap shrink-0 shadow-xs",
        tones[tone],
      )}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span className="text-[12px] font-bold tabular-nums">{value}</span>
      <span className="text-[10px] font-semibold uppercase tracking-wider opacity-75">
        {label}
      </span>
    </div>
  );
}
