// app/center/dashboard/dashboards/HospitalDashboard.tsx
"use client";

import { useDashboard } from "../DashboardContext";
import { motion } from "framer-motion";
import {
  RefreshCw,
  AlertTriangle,
  Calendar,
  Activity,
  Clock,
  Users,
  AlertCircle,
  Bed,
  Timer,
  CheckCircle2,
  Circle,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue, poppins } from "@/app/utils/constants";

import { useSurgeries } from "./hooks/useSurgeries";
import { useAppointments } from "./hooks/useAppointments";
import { useEmergencyStats } from "./hooks/useEmergencyStat";
import { useBedOccupancy } from "./hooks/useBedOccupancy";

import BedOccupancyChart from "./components/BedOccupancyChart";
import AmbulanceETA from "./components/AmbulanceETA";

const formatTime = (iso: string) => {
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) throw new Error();
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "—";
  }
};

const spring = { type: "spring", stiffness: 200, damping: 25 } as const;

export default function HospitalDashboard() {
  const { center, user } = useDashboard();
  const today = new Date().toISOString().split("T")[0];

  const {
    occupancy,
    loading: bedLoading,
    error: bedError,
  } = useBedOccupancy(center?.id, user?.id); // ← restore args
  const {
    emergency,
    loading: erLoading,
    error: erError,
  } = useEmergencyStats(center?.id, user?.id); // ← restore args
  const {
    appointments,
    loading: aptLoading,
    error: aptError,
  } = useAppointments({ date: today });
  const {
    surgeries,
    loading: surgeryLoading,
    error: surgeryError,
  } = useSurgeries(center?.id, user?.id);

  const ambulanceArrivals = emergency?.arrivals ?? [];
  const appointmentsCount = appointments?.length || 0;
  const erWaiting = emergency?.patientsWaiting ?? 0;
  const bedsTotal = occupancy?.total ?? 0;
  const bedsFree = occupancy?.available ?? 0;

  const isLoading = bedLoading || erLoading || aptLoading || surgeryLoading;

  if (isLoading) return <LoadingState />;

  const firstError = bedError || erError || aptError || surgeryError;
  if (firstError) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center max-w-md mx-auto mt-8"
        role="alert"
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-6 h-6 text-rose-600" />
        </div>
        <p className="text-sm font-bold text-rose-800">
          Couldn't load hospital data
        </p>
        <p className="text-xs text-rose-700/80 mt-1">{String(firstError)}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      {/* ─── Header ─────────────────────────────────────── */}
      <header className="pt-1 lg:pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-[10px] md:text-[11px] font-bold text-emerald-600 uppercase tracking-[0.15em] truncate">
                Hospital
                {center?.centerName ? ` · ${center.centerName}` : ""}
              </span>
            </div>
            <h1
              className={cn(
                "text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight",
                poppins.className,
              )}
            >
              Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}{" "}
              · Real-time overview
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 min-h-11 px-4 bg-white border border-slate-200 rounded-xl shadow-xs hover:bg-slate-50 active:scale-95 transition-all"
            aria-label="Refresh"
          >
            <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
              Refresh
            </span>
          </button>
        </div>
      </header>

      {/* ─── Status chips row ───────────────────────────── */}
      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Bed}
          label="Beds free"
          value={`${bedsFree}/${bedsTotal}`}
          tone="emerald"
        />
        <StatChip
          icon={Users}
          label="ER waiting"
          value={String(erWaiting)}
          tone={erWaiting > 0 ? "rose" : "emerald"}
        />
        <StatChip
          icon={Activity}
          label="Surgeries"
          value={String(surgeries?.today ?? 0)}
          tone="slate"
        />
        <StatChip
          icon={Calendar}
          label="Appointments"
          value={String(appointmentsCount)}
          tone="emerald"
        />
      </div>

      {/* ─── Hero grid: bed chart + compact stats ───────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
        {/* Left: bed occupancy chart (renders its own card) */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.3 }}
          className="lg:col-span-2 min-w-0"
        >
          <BedOccupancyChart data={occupancy} />
        </motion.div>

        {/* Right: 3 compact stats */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.3 }}
          className="space-y-3 min-w-0"
        >
          <CompactStat
            label="ER Waiting"
            value={erWaiting}
            icon={Users}
            tone={erWaiting > 0 ? "rose" : "emerald"}
            footnote={erWaiting > 0 ? "Active" : "Clear"}
          />
          <CompactStat
            label="Avg ER Wait"
            value={emergency?.avgWaitTime ?? 0}
            suffix="m"
            icon={Timer}
            tone="amber"
          />
          <CompactStat
            label="Surgeries Today"
            value={surgeries?.today ?? 0}
            icon={Activity}
            tone="slate"
            footnote={`${surgeries?.completed ?? 0} done`}
          />
        </motion.div>
      </div>

      {/* ─── Widgets row: ER waitlist + appointments ────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.3 }}
          className="min-w-0"
        >
          <EmergencyWaitList
            patients={emergency?.patients || []}
            loading={erLoading}
          />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.3 }}
          className="min-w-0"
        >
          <TodayAppointments
            appointments={appointments || []}
            loading={aptLoading}
          />
        </motion.div>
      </div>

      {/* ─── Ambulance strip ────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.3 }}
      >
        <AmbulanceETA arrivals={ambulanceArrivals} loading={erLoading} />
      </motion.div>
    </motion.div>
  );
}

// ─── Stat chip ─────────────────────────────────────────
function StatChip({
  icon: Icon,
  label,
  value,
  tone = "slate",
}: {
  icon: any;
  label: string;
  value: string;
  tone?: "emerald" | "rose" | "slate" | "amber";
}) {
  const tones = {
    emerald: "bg-emerald-50 border-emerald-200 text-emerald-800",
    rose: "bg-rose-50 border-rose-200 text-rose-800",
    slate: "bg-white border-slate-200 text-slate-700",
    amber: "bg-amber-50 border-amber-200 text-amber-800",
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

// ─── Compact stat ──────────────────────────────────────
function CompactStat({
  label,
  value,
  suffix = "",
  footnote,
  icon: Icon,
  tone = "emerald",
}: {
  label: string;
  value: number | string;
  suffix?: string;
  footnote?: string;
  icon: any;
  tone?: "emerald" | "rose" | "slate" | "amber";
}) {
  const tones = {
    emerald: {
      icon: "bg-emerald-50 text-emerald-600 border-emerald-100",
      foot: "text-emerald-700 bg-emerald-50 border-emerald-200",
    },
    rose: {
      icon: "bg-rose-50 text-rose-600 border-rose-100",
      foot: "text-rose-700 bg-rose-50 border-rose-200",
    },
    slate: {
      icon: "bg-slate-100 text-slate-600 border-slate-200",
      foot: "text-slate-700 bg-slate-100 border-slate-200",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600 border-amber-100",
      foot: "text-amber-700 bg-amber-50 border-amber-200",
    },
  } as const;
  const t = tones[tone];

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={spring}
      className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs hover:shadow-md transition-shadow"
    >
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div
          className={cn(
            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
            t.icon,
          )}
        >
          <Icon className="w-4 h-4" />
        </div>
        {footnote && (
          <span
            className={cn(
              "text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap uppercase tracking-wider",
              t.foot,
            )}
          >
            {footnote}
          </span>
        )}
      </div>
      <h3
        className={cn(
          "text-3xl md:text-4xl font-bold text-slate-900 tabular-nums leading-none tracking-tighter",
          bebasNeue.className,
        )}
      >
        {value}
        {suffix && (
          <span className="text-lg text-slate-400 ml-1 font-sans">
            {suffix}
          </span>
        )}
      </h3>
      <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-1.5">
        {label}
      </p>
    </motion.div>
  );
}

// ─── Emergency waitlist ────────────────────────────────
function EmergencyWaitList({
  patients,
  loading,
}: {
  patients: any[];
  loading: boolean;
}) {
  const hasPatients = patients && patients.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-xs overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-gradient-to-r from-rose-50/60 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4 text-rose-600" />
        </div>
        <h3
          className={cn(
            "text-sm font-bold text-slate-900 tracking-tight",
            poppins.className,
          )}
        >
          Emergency Waitlist
        </h3>
        <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
          {patients?.length || 0}
        </span>
      </div>

      {/* Body */}
      <div className="p-3 space-y-1.5 flex-1">
        {loading ? (
          <>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </>
        ) : hasPatients ? (
          patients.slice(0, 5).map((p: any, i: number) => (
            <motion.div
              key={p.id || i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-center gap-2.5 p-2 bg-slate-50/70 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-rose-500 to-red-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm shadow-rose-500/20">
                {(p.name || "?").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {p.name || "Unknown"}
                </p>
                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <Circle className="w-1.5 h-1.5 fill-current text-rose-400 shrink-0" />
                  {p.chiefComplaint ? `${p.chiefComplaint} · ` : ""}
                  Acuity {p.acuity || "—"}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-xs font-bold text-rose-600 tabular-nums">
                  {p.waitTime || 0}m
                </span>
                <p className="text-[8px] uppercase tracking-wider text-slate-400 font-semibold leading-none mt-0.5">
                  wait
                </p>
              </div>
            </motion.div>
          ))
        ) : (
          <div className="py-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs font-bold text-slate-700">All clear</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              No patients waiting in ER
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Today's appointments ──────────────────────────────
function TodayAppointments({
  appointments,
  loading,
}: {
  appointments: any[];
  loading: boolean;
}) {
  const hasAppointments = appointments && appointments.length > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-xs overflow-hidden flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-gradient-to-r from-emerald-50/60 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4 text-emerald-600" />
        </div>
        <h3
          className={cn(
            "text-sm font-bold text-slate-900 tracking-tight",
            poppins.className,
          )}
        >
          Today's Appointments
        </h3>
        <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
          {appointments?.length || 0}
        </span>
      </div>

      {/* Body */}
      <div className="p-3 space-y-1.5 flex-1">
        {loading ? (
          <>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 bg-slate-100 rounded-xl animate-pulse"
              />
            ))}
          </>
        ) : hasAppointments ? (
          appointments.slice(0, 5).map((apt: any, i: number) => (
            <motion.div
              key={apt.id || i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-center gap-2.5 p-2 bg-slate-50/70 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/20">
                {(apt.patientName || "?").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {apt.patientName || "Unknown"}
                </p>
                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <Clock className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                  {apt.startTime ? formatTime(apt.startTime) : "No time"}
                </p>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full shrink-0 border",
                  apt.status === "completed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : apt.status === "scheduled" || apt.status === "confirmed"
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : apt.status === "cancelled"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-slate-100 text-slate-700 border-slate-200",
                )}
              >
                {apt.status || "scheduled"}
              </span>
            </motion.div>
          ))
        ) : (
          <div className="py-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center mx-auto mb-2">
              <Calendar className="w-5 h-5 text-slate-400" />
            </div>
            <p className="text-xs font-bold text-slate-700">Nothing booked</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              No appointments today
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Loading skeleton (matches real layout) ───────────
function LoadingState() {
  const Pulse = ({ className }: { className: string }) => (
    <div
      className={cn("animate-pulse bg-slate-200/80 rounded-xl", className)}
    />
  );

  return (
    <div className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}>
      {/* Header */}
      <div className="space-y-2">
        <Pulse className="h-3 w-32" />
        <Pulse className="h-8 w-56 lg:h-10 lg:w-72" />
        <Pulse className="h-3 w-48" />
      </div>

      {/* Chips */}
      <div className="flex gap-2 overflow-hidden">
        <Pulse className="h-9 w-28 rounded-full shrink-0" />
        <Pulse className="h-9 w-28 rounded-full shrink-0" />
        <Pulse className="h-9 w-28 rounded-full shrink-0" />
        <Pulse className="h-9 w-28 rounded-full shrink-0" />
      </div>

      {/* Hero grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 md:gap-4">
        <div className="lg:col-span-2">
          <Pulse className="h-[280px] w-full" />
        </div>
        <div className="space-y-3">
          <Pulse className="h-[88px] w-full" />
          <Pulse className="h-[88px] w-full" />
          <Pulse className="h-[88px] w-full" />
        </div>
      </div>

      {/* Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <Pulse className="h-[280px] w-full" />
        <Pulse className="h-[280px] w-full" />
      </div>

      {/* Ambulance strip */}
      <Pulse className="h-20 w-full" />
    </div>
  );
}
