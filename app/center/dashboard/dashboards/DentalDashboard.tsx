// app/center/dashboard/dashboards/DentalDashboard.tsx
"use client";

import { useDashboard } from "../DashboardContext";
import { motion } from "framer-motion";
import {
  Calendar,
  Syringe,
  Droplet,
  Smile,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useDentalInventory } from "./hooks/useDentalInventory";
import { useTreatments } from "./hooks/useTreatments";
import { useAppointments } from "./hooks/useAppointments";
import { useSterilization } from "./hooks/useSterilization";

export default function DentalDashboard() {
  const { center, user } = useDashboard();
  const today = new Date().toISOString().split("T")[0];

  const {
    appointments,
    loading: aptLoading,
    error: aptError,
  } = useAppointments({
    date: today,
    serviceType: "dental",
  });
  const {
    treatments,
    loading: txLoading,
    error: txError,
  } = useTreatments(center?.id, user?.id);
  const {
    sterilization,
    loading: sterLoading,
    error: sterError,
  } = useSterilization(center?.id, user?.id);
  const {
    inventory,
    loading: invLoading,
    error: invError,
  } = useDentalInventory(center?.id, user?.id);

  const totalAppointments = appointments?.length || 0;
  const confirmedAppointments =
    appointments?.filter((a: any) => a.status === "confirmed").length || 0;
  const checkedInAppointments =
    appointments?.filter((a: any) => a.status === "checked-in").length || 0;
  const noShowAppointments =
    appointments?.filter((a: any) => a.status === "no-show").length || 0;

  const activeTreatments = treatments?.active || 0;
  const completedToday = treatments?.completedToday || 0;
  const avgDaily = treatments?.avgDaily || 0;

  const sterReady = sterilization?.ready || 0;
  const sterTotal = sterilization?.total || 0;
  const sterInProgress = sterilization?.inProgress || 0;

  const lowStock = inventory?.lowStock || 0;
  const critical = inventory?.critical || 0;

  const isLoading = aptLoading || txLoading || sterLoading || invLoading;
  const firstError = aptError || txError || sterError || invError;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Dental${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Dental Practice"
        subtitle="Live overview"
        onRefresh={() => window.location.reload()}
      />

      {firstError && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-rose-800">
              Couldn't load dental data
            </p>
            <p className="text-xs text-rose-700/80 mt-0.5">
              {String(firstError)}
            </p>
          </div>
        </div>
      )}

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Calendar}
          label="Appointments"
          value={String(totalAppointments)}
          tone="blue"
        />
        <StatChip
          icon={Smile}
          label="Active treatments"
          value={String(activeTreatments)}
          tone="emerald"
        />
        <StatChip
          icon={Syringe}
          label="Sterilized"
          value={`${sterReady}/${sterTotal}`}
          tone={sterReady === sterTotal ? "emerald" : "amber"}
        />
        <StatChip
          icon={Droplet}
          label="Low stock"
          value={String(lowStock)}
          tone={lowStock > 0 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Today's Appointments"
          value={totalAppointments}
          change={`${confirmedAppointments} confirmed`}
          icon={Calendar}
          color="blue"
          subtext={`${checkedInAppointments} checked in · ${noShowAppointments} no-show`}
          loading={aptLoading}
          trend={totalAppointments > noShowAppointments ? "up" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Active Treatments"
          value={activeTreatments}
          change={`${completedToday} done`}
          icon={Smile}
          color="purple"
          subtext={`Avg ${avgDaily} daily`}
          loading={txLoading}
          trend={completedToday > avgDaily ? "up" : "down"}
          index={1}
        />
        <StatsCard
          label="Sterilization"
          value={`${sterReady}/${sterTotal}`}
          change={`${sterInProgress} in progress`}
          icon={Syringe}
          color={sterReady === sterTotal ? "green" : "amber"}
          subtext={`${Math.max(0, sterTotal - sterReady)} not ready`}
          loading={sterLoading}
          trend={sterReady < sterTotal * 0.5 ? "down" : "up"}
          index={2}
        />
        <StatsCard
          label="Low Stock"
          value={lowStock}
          change={`${critical} critical`}
          icon={Droplet}
          color={critical > 0 ? "red" : "orange"}
          subtext="Need reorder"
          loading={invLoading}
          trend={lowStock > 5 ? "down" : "neutral"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <DentalAppointments appointments={appointments} loading={aptLoading} />
        <SterilizationStatus
          items={sterilization?.items || []}
          loading={sterLoading}
        />
      </div>

      <DentalInventoryAlert items={inventory?.criticalItems || []} />
    </motion.div>
  );
}

// ─── Widgets ────────────────────────────────────────
function DentalAppointments({
  appointments,
  loading,
}: {
  appointments: any[];
  loading: boolean;
}) {
  const hasAny = appointments && appointments.length > 0;
  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-xs overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-gradient-to-r from-blue-50/60 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0">
          <Calendar className="w-4 h-4 text-blue-600" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 tracking-tight">
          Today's Appointments
        </h3>
        <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
          {appointments?.length || 0}
        </span>
      </div>
      <div className="p-3 space-y-1.5 flex-1">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 bg-slate-100 rounded-xl animate-pulse"
            />
          ))
        ) : hasAny ? (
          appointments.slice(0, 5).map((apt: any, i: number) => (
            <motion.div
              key={apt.id || i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-center gap-2.5 p-2 bg-slate-50/70 rounded-xl border border-slate-100"
            >
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/20">
                {(apt.patientName || "?").charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {apt.patientName || "Unknown"}
                </p>
                <p className="text-[10px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <Clock className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                  {apt.startTime || "No time"}
                </p>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full shrink-0 border",
                  apt.status === "confirmed"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : apt.status === "checked-in"
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : apt.status === "no-show"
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

function SterilizationStatus({
  items,
  loading,
}: {
  items: any[];
  loading: boolean;
}) {
  const hasAny = items && items.length > 0;
  return (
    <div className="bg-white rounded-2xl border border-slate-200/70 shadow-xs overflow-hidden flex flex-col h-full">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center gap-2 bg-gradient-to-r from-cyan-50/60 to-transparent">
        <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-cyan-600" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 tracking-tight">
          Sterilization
        </h3>
        <span className="ml-auto text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full tabular-nums">
          {items?.length || 0}
        </span>
      </div>
      <div className="p-3 space-y-1.5 flex-1">
        {loading ? (
          [1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-12 bg-slate-100 rounded-xl animate-pulse"
            />
          ))
        ) : hasAny ? (
          items.slice(0, 5).map((item: any, i: number) => (
            <motion.div
              key={item.id || i}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="flex items-center gap-2.5 p-2 bg-slate-50/70 rounded-xl border border-slate-100"
            >
              <div className="w-8 h-8 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center shrink-0">
                <Syringe className="w-4 h-4 text-cyan-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {item.name || "Instrument set"}
                </p>
                <p className="text-[10px] text-slate-500 truncate mt-0.5">
                  Last cycle: {item.lastCycle || "—"}
                </p>
              </div>
              <span
                className={cn(
                  "px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded-full shrink-0 border",
                  item.status === "ready"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : item.status === "in-progress"
                      ? "bg-amber-50 text-amber-700 border-amber-200"
                      : "bg-rose-50 text-rose-700 border-rose-200",
                )}
              >
                {item.status || "clean"}
              </span>
            </motion.div>
          ))
        ) : (
          <div className="py-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
            <p className="text-xs font-bold text-slate-700">All clear</p>
            <p className="text-[10px] text-slate-500 mt-0.5">
              No sterilization items
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function DentalInventoryAlert({ items }: { items: any[] }) {
  if (!items || items.length === 0) return null;
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4"
    >
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
          <AlertCircle className="w-4 h-4 text-amber-700" />
        </div>
        <h3 className="text-sm font-bold text-slate-900">Critical Inventory</h3>
        <span className="ml-auto text-[10px] font-bold text-amber-800 bg-white border border-amber-200 px-2 py-0.5 rounded-full tabular-nums">
          {items.length}
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {items.slice(0, 6).map((item: any, i: number) => (
          <div
            key={item.id || i}
            className="bg-white rounded-xl px-3 py-2 border border-amber-100 flex items-center gap-2"
          >
            <p className="text-xs font-bold text-slate-900 truncate flex-1">
              {item.name}
            </p>
            <span className="text-[11px] font-bold text-amber-700 tabular-nums shrink-0">
              {item.quantity} left
            </span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
