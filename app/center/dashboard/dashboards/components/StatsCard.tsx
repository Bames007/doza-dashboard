// app/center/dashboard/dashboards/components/StatsCard.tsx
"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue, poppins } from "@/app/utils/constants";

const spring = { type: "spring", stiffness: 200, damping: 25 } as const;

const TONES = {
  emerald: {
    icon: "bg-emerald-50 text-emerald-600 border-emerald-100",
    change: "text-emerald-700 bg-emerald-50 border-emerald-200",
  },
  blue: {
    icon: "bg-blue-50 text-blue-600 border-blue-100",
    change: "text-blue-700 bg-blue-50 border-blue-200",
  },
  purple: {
    icon: "bg-purple-50 text-purple-600 border-purple-100",
    change: "text-purple-700 bg-purple-50 border-purple-200",
  },
  amber: {
    icon: "bg-amber-50 text-amber-600 border-amber-100",
    change: "text-amber-700 bg-amber-50 border-amber-200",
  },
  rose: {
    icon: "bg-rose-50 text-rose-600 border-rose-100",
    change: "text-rose-700 bg-rose-50 border-rose-200",
  },
  slate: {
    icon: "bg-slate-100 text-slate-600 border-slate-200",
    change: "text-slate-700 bg-slate-100 border-slate-200",
  },
} as const;

type ToneKey = keyof typeof TONES;

function resolveTone(color?: string): ToneKey {
  switch ((color || "").toLowerCase()) {
    case "green":
    case "emerald":
      return "emerald";
    case "blue":
      return "blue";
    case "purple":
      return "purple";
    case "amber":
    case "orange":
      return "amber";
    case "red":
    case "rose":
      return "rose";
    default:
      return "slate";
  }
}

export default function StatsCard({
  label,
  value,
  change,
  icon: Icon,
  color,
  subtext,
  loading,
  trend,
  index,
}: {
  label: string;
  value: string | number;
  change?: string;
  icon: any;
  color?: string;
  subtext?: string;
  loading?: boolean;
  trend?: "up" | "down" | "neutral";
  index?: number;
}) {
  const tone = TONES[resolveTone(color)];

  // Trend color follows trend direction, NOT card tone.
  // A "down" trend is always red even on a "blue" card — this is
  // essential for semantic consistency.
  const trendColor =
    trend === "up"
      ? "text-emerald-600"
      : trend === "down"
        ? "text-rose-600"
        : "text-slate-500";

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="w-9 h-9 bg-slate-100 rounded-xl animate-pulse" />
          <div className="w-16 h-5 bg-slate-100 rounded-full animate-pulse" />
        </div>
        <div className="h-9 w-24 bg-slate-200 rounded mb-2 animate-pulse" />
        <div className="h-2.5 w-20 bg-slate-100 rounded animate-pulse" />
        <div className="h-2.5 w-28 bg-slate-100 rounded mt-2 animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: (index || 0) * 0.05, duration: 0.25 }}
      whileHover={{ y: -2, transition: spring }}
      className={cn(
        "group bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs",
        "hover:shadow-md hover:border-slate-300/80",
        "transition-[box-shadow,border-color]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div
          className={cn(
            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
            "transition-transform duration-200 group-hover:scale-105",
            tone.icon,
          )}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
        {(change || trend) && (
          <div className="flex items-center gap-1 shrink-0">
            {trend === "up" && (
              <TrendingUp
                className={cn("w-3.5 h-3.5", trendColor)}
                aria-hidden="true"
              />
            )}
            {trend === "down" && (
              <TrendingDown
                className={cn("w-3.5 h-3.5", trendColor)}
                aria-hidden="true"
              />
            )}
            {change && (
              <span
                className={cn(
                  "text-[11px] font-semibold px-2 py-0.5 rounded-full border tracking-wide whitespace-nowrap tabular-nums",
                  tone.change,
                )}
              >
                {change}
              </span>
            )}
          </div>
        )}
      </div>

      <h3
        className={cn(
          "text-3xl md:text-4xl font-bold text-slate-900 tabular-nums leading-none tracking-tighter",
          bebasNeue.className,
        )}
      >
        {value}
      </h3>
      <p
        className={cn(
          "text-[10px] font-bold text-slate-600 uppercase tracking-wider mt-1.5",
          poppins.className,
        )}
      >
        {label}
      </p>
      {subtext && (
        <p className="text-xs text-slate-500 mt-1 leading-snug line-clamp-2">
          {subtext}
        </p>
      )}
    </motion.div>
  );
}
