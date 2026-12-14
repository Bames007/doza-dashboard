// app/center/dashboard/dashboards/components/BedOccupancyChart.tsx
"use client";

import { motion } from "framer-motion";
import { Bed, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue } from "@/app/utils/constants";

const spring = { type: "spring", stiffness: 200, damping: 25 } as const;

interface BedOccupancyChartProps {
  data: {
    total: number;
    occupied: number;
    reserved?: number;
    history?: { date: string; occupancy: number }[];
  };
}

export default function BedOccupancyChart({ data }: BedOccupancyChartProps) {
  const total = data?.total || 1;
  const occupied = data?.occupied || 0;
  const reserved = data?.reserved ?? Math.max(0, Math.floor(total * 0.1));
  const available = Math.max(0, total - occupied - reserved);
  const occupancyRate = Math.round((occupied / total) * 100);

  const occupiedPct = Math.min(100, (occupied / total) * 100);
  const reservedPct = Math.min(100, (reserved / total) * 100);
  const availablePct = Math.max(0, 100 - occupiedPct - reservedPct);

  const tone =
    occupancyRate > 85
      ? {
          number: "text-rose-600",
          bar: "bg-rose-500",
          pill: "bg-rose-50 text-rose-700 border-rose-200",
          label: "Critical",
        }
      : occupancyRate > 70
        ? {
            number: "text-amber-600",
            bar: "bg-amber-500",
            pill: "bg-amber-50 text-amber-700 border-amber-200",
            label: "High",
          }
        : {
            number: "text-emerald-600",
            bar: "bg-emerald-500",
            pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
            label: "Healthy",
          };

  // Real trend from history — hide pill entirely if < 2 points
  const trend = (() => {
    if (!data.history || data.history.length < 2) return null;
    const first = data.history[0].occupancy;
    const last = data.history[data.history.length - 1].occupancy;
    const delta = last - first;
    const pct = first > 0 ? (delta / first) * 100 : 0;
    return {
      direction: delta > 0 ? "up" : delta < 0 ? "down" : "flat",
      pct: Math.abs(pct),
    } as const;
  })();

  // Sparkline path
  const sparkline = (() => {
    if (!data.history || data.history.length < 2) {
      // Flat "stable" line — visually communicates "no trend data"
      return {
        path: "M 0 15 L 25 15 L 50 14 L 75 15 L 100 15",
        areaPath: "M 0 15 L 25 15 L 50 14 L 75 15 L 100 15 L 100 30 L 0 30 Z",
        lastY: 15,
        hasData: false,
      };
    }
    const max = Math.max(...data.history.map((h) => h.occupancy), 1);
    const step = 100 / (data.history.length - 1);
    const points = data.history.map((h, i) => ({
      x: i * step,
      y: 28 - (h.occupancy / max) * 24,
    }));
    const path = points
      .map(
        (p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
      )
      .join(" ");
    const areaPath = `${path} L 100 30 L 0 30 Z`;
    return {
      path,
      areaPath,
      lastY: points[points.length - 1].y,
      hasData: true,
    };
  })();

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={spring}
      className="relative bg-white rounded-2xl p-4 md:p-5 border border-slate-200/70 shadow-xs hover:shadow-md transition-[box-shadow,border-color] flex flex-col justify-between h-full overflow-hidden"
    >
      {/* Ambient tone glow — bottom-right */}
      <div
        aria-hidden
        className={cn(
          "absolute -bottom-12 -right-12 w-40 h-40 rounded-full blur-3xl opacity-30 pointer-events-none",
          tone.bar,
        )}
      />

      <div className="relative">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
              <Bed className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 leading-tight truncate">
                Bed Utilization
              </h3>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider leading-none mt-0.5">
                Live occupancy
              </p>
            </div>
          </div>

          {/* Live pulse indicator */}
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <span className="relative flex w-1.5 h-1.5">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-emerald-500" />
            </span>
            <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider">
              Live
            </span>
          </div>
        </div>

        {/* Hero: big % + status pill + sparkline */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2 flex-wrap">
              <h2
                className={cn(
                  "text-4xl md:text-5xl font-bold tabular-nums leading-none tracking-tighter",
                  bebasNeue.className,
                  tone.number,
                )}
              >
                {occupancyRate}%
              </h2>
              <span
                className={cn(
                  "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full border shrink-0",
                  tone.pill,
                )}
              >
                {tone.label}
              </span>
            </div>

            {/* Trend — only if we have real data */}
            {trend && (
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1.5">
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 font-bold",
                    trend.direction === "up"
                      ? "text-rose-600"
                      : trend.direction === "down"
                        ? "text-emerald-600"
                        : "text-slate-500",
                  )}
                >
                  {trend.direction === "up" && (
                    <TrendingUp className="w-3 h-3" aria-hidden="true" />
                  )}
                  {trend.direction === "down" && (
                    <TrendingDown className="w-3 h-3" aria-hidden="true" />
                  )}
                  {trend.direction === "flat" && (
                    <Minus className="w-3 h-3" aria-hidden="true" />
                  )}
                  {trend.pct.toFixed(1)}%
                </span>
                <span className="font-medium">vs last week</span>
              </div>
            )}

            {!trend && (
              <p className="text-[11px] text-slate-400 mt-1.5">
                Trend data unavailable
              </p>
            )}
          </div>

          {/* Sparkline */}
          <div className="w-24 h-10 md:w-28 md:h-11 shrink-0">
            <svg
              viewBox="0 0 100 30"
              className="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <linearGradient
                  id="bed-spark-gradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={sparkline.hasData ? "#10B981" : "#94A3B8"}
                    stopOpacity="0.3"
                  />
                  <stop
                    offset="100%"
                    stopColor={sparkline.hasData ? "#10B981" : "#94A3B8"}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>
              <path d={sparkline.areaPath} fill="url(#bed-spark-gradient)" />
              <path
                d={sparkline.path}
                fill="none"
                stroke={sparkline.hasData ? "#10B981" : "#94A3B8"}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx="100"
                cy={sparkline.lastY}
                r="3"
                fill={sparkline.hasData ? "#10B981" : "#94A3B8"}
                stroke="white"
                strokeWidth="1.5"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Segmented bar — visual split */}
      <div className="relative mt-4">
        <div className="flex h-2.5 rounded-full overflow-hidden bg-slate-100">
          {occupiedPct > 0 && (
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${occupiedPct}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className={cn("h-full", tone.bar)}
            />
          )}
          {reservedPct > 0 && (
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${reservedPct}%` }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.1 }}
              className="h-full bg-slate-400"
            />
          )}
          {availablePct > 0 && (
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${availablePct}%` }}
              transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
              className="h-full bg-emerald-200"
            />
          )}
        </div>
      </div>

      {/* Metrics row — 4 columns */}
      <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-slate-100">
        <div className="min-w-0">
          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
            <span
              className={cn("w-1.5 h-1.5 rounded-full shrink-0", tone.bar)}
            />
            <span className="truncate">Occupied</span>
          </p>
          <p className="text-base md:text-lg font-bold text-slate-900 tabular-nums leading-none tracking-tight">
            {occupied}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
            <span className="truncate">Reserved</span>
          </p>
          <p className="text-base md:text-lg font-bold text-slate-900 tabular-nums leading-none tracking-tight">
            {reserved}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-200 shrink-0" />
            <span className="truncate">Available</span>
          </p>
          <p className="text-base md:text-lg font-bold text-emerald-600 tabular-nums leading-none tracking-tight">
            {available}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-[9px] md:text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 truncate">
            Total
          </p>
          <p className="text-base md:text-lg font-bold text-slate-900 tabular-nums leading-none tracking-tight">
            {total}
          </p>
        </div>
      </div>
    </motion.div>
  );
}
