// app/center/dashboard/dashboards/EmergencyDashboard.tsx
"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import {
  Users,
  HeartPulse,
  Ambulance,
  Plus,
  Activity,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue, poppins } from "@/app/utils/constants";

// Use unified patients hook with department filter
import { usePatients, Patient } from "../dashboards/hooks/usePatients";
// Keep stats hooks
import { useCriticalPatients } from "../dashboards/hooks/useCriticalPatients";
import { useAmbulanceArrivals } from "../dashboards/hooks/useAmbulanceArrivals";

// Shared components
import PatientList from "../dashboards/components/emergency_components/PatientList";
import CriticalList from "../dashboards/components/CriticalList";
import AmbulanceETA from "../dashboards/components/AmbulanceETA";
import AddPatientModal from "../dashboards/components/emergency_components/AddPatientModal";
import EditPatientModal from "../dashboards/components/emergency_components/EditPatientModal";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../dashboards/components/emergency_components/tabs";

const spring = { type: "spring", stiffness: 200, damping: 25 } as const;

// ─── Stats Card ──────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color, subtitle, trend }: any) {
  const toneMap: Record<
    string,
    { icon: string; glow: string; accent: string; trend: string }
  > = {
    emerald: {
      icon: "bg-emerald-50 text-emerald-600 border-emerald-100",
      glow: "from-emerald-500/10",
      accent: "from-emerald-400 to-teal-500",
      trend: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    blue: {
      icon: "bg-blue-50 text-blue-600 border-blue-100",
      glow: "from-blue-500/10",
      accent: "from-blue-400 to-indigo-500",
      trend: "bg-blue-50 text-blue-700 border-blue-200",
    },
    purple: {
      icon: "bg-purple-50 text-purple-600 border-purple-100",
      glow: "from-purple-500/10",
      accent: "from-purple-400 to-violet-500",
      trend: "bg-purple-50 text-purple-700 border-purple-200",
    },
    amber: {
      icon: "bg-amber-50 text-amber-600 border-amber-100",
      glow: "from-amber-500/10",
      accent: "from-amber-400 to-orange-500",
      trend: "bg-amber-50 text-amber-700 border-amber-200",
    },
    rose: {
      icon: "bg-rose-50 text-rose-600 border-rose-100",
      glow: "from-rose-500/10",
      accent: "from-rose-400 to-pink-500",
      trend: "bg-rose-50 text-rose-700 border-rose-200",
    },
    slate: {
      icon: "bg-slate-100 text-slate-600 border-slate-200",
      glow: "from-slate-500/10",
      accent: "from-slate-400 to-slate-500",
      trend: "bg-slate-100 text-slate-700 border-slate-200",
    },
  };

  const tone = toneMap[color] || toneMap.emerald;

  // Trend color follows direction, NOT card tone — a down trend must
  // always read as negative even on a "blue" card.
  const trendStyles = trend
    ? trend.direction === "up"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : "bg-rose-50 text-rose-700 border-rose-200"
    : "";

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={spring}
      className="group relative overflow-hidden bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs hover:shadow-lg hover:border-slate-300/80 transition-[box-shadow,border-color]"
    >
      {/* Ambient tone glow — bottom-right corner, subtle */}
      <div
        aria-hidden
        className={cn(
          "absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-gradient-to-br to-transparent blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none",
          tone.glow,
        )}
      />

      {/* Top accent bar — tone color, grows on hover */}
      <div
        aria-hidden
        className={cn(
          "absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300",
          tone.accent,
        )}
      />

      {/* Header row: icon + trend */}
      <div className="relative flex items-center justify-between gap-2 mb-3">
        <div
          className={cn(
            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
            "transition-all duration-300 group-hover:scale-110 group-hover:rotate-3",
            tone.icon,
          )}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>

        {trend && (
          <div
            className={cn(
              "inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full border",
              "text-[10px] font-bold tabular-nums uppercase tracking-wider",
              trendStyles,
            )}
          >
            {trend.direction === "up" ? (
              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="w-3 h-3" aria-hidden="true" />
            )}
            {trend.value}%
          </div>
        )}
      </div>

      {/* Value */}
      <h3
        className={cn(
          "relative text-3xl md:text-4xl font-bold text-slate-900 tabular-nums leading-none tracking-tighter",
          bebasNeue.className,
        )}
      >
        {typeof value === "number" ? value.toLocaleString() : value}
      </h3>

      {/* Label */}
      <p className="relative text-[10px] font-bold text-slate-600 uppercase tracking-wider mt-1.5">
        {label}
      </p>

      {/* Subtitle */}
      {subtitle && (
        <p className="relative text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────
function EmergencySkeleton() {
  return (
    <div className="space-y-6 pb-20 px-4 sm:px-0 animate-pulse">
      {/* Header skeleton */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <div className="h-4 w-0.5 rounded-full bg-slate-200" />
          <div className="h-3 w-40 bg-slate-200 rounded" />
        </div>
        <div className="h-8 w-64 bg-slate-200 rounded" />
        <div className="h-3 w-80 bg-slate-100 rounded mt-2" />
      </div>
      {/* Stats skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-4 border border-slate-200/70"
          >
            <div className="flex justify-between mb-2.5">
              <div className="w-9 h-9 bg-slate-200 rounded-xl" />
              <div className="w-12 h-4 bg-slate-200 rounded" />
            </div>
            <div className="h-8 w-24 bg-slate-200 rounded mb-2" />
            <div className="h-2.5 w-20 bg-slate-100 rounded" />
          </div>
        ))}
      </div>
      {/* Tabs skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          <div className="h-9 w-24 bg-slate-200 rounded-xl" />
          <div className="h-9 w-24 bg-slate-200 rounded-xl" />
          <div className="h-9 w-24 bg-slate-200 rounded-xl" />
        </div>
      </div>
      <div className="bg-white rounded-2xl p-4 border border-slate-200/70">
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-10 bg-slate-200 rounded-xl" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 w-32 bg-slate-200 rounded" />
                <div className="h-2.5 w-48 bg-slate-100 rounded" />
              </div>
              <div className="w-14 h-5 bg-slate-200 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────
export default function EmergencyDashboard() {
  const { center, user } = useDashboard();

  const {
    patients,
    loading,
    refetch,
    addPatient,
    updatePatient,
    deletePatient,
  } = usePatients(center?.id, user?.id, "emergency");

  const { critical } = useCriticalPatients(center?.id, user?.id);
  const { arrivals } = useAmbulanceArrivals(center?.id, user?.id);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);

  const totalPatients = patients.length;
  const waiting = patients.filter((p) => p.status === "waiting").length;
  const inTreatment = patients.filter(
    (p) => p.status === "in-treatment",
  ).length;
  const avgWait =
    patients
      .filter((p) => p.triageTime && p.arrivalTime)
      .reduce((acc, p) => {
        const wait =
          (new Date(p.triageTime!).getTime() -
            new Date(p.arrivalTime!).getTime()) /
          60000;
        return acc + wait;
      }, 0) /
    (patients.filter((p) => p.triageTime && p.arrivalTime).length || 1);

  if (loading) return <EmergencySkeleton />;

  return (
    <div className={cn("space-y-6 pb-20 px-4 sm:px-0", poppins.className)}>
      {/* ─── Header ──────────────────────────────────────────────── */}
      <header className="pt-1 lg:pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1.5 min-w-0">
              <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-[10px] md:text-[11px] font-bold text-emerald-600 uppercase tracking-[0.15em] truncate">
                Emergency Department
                {center?.centerName ? ` · ${center.centerName}` : ""}
              </span>
              <span className="text-[9px] md:text-[10px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full shrink-0 tabular-nums">
                {totalPatients}
              </span>
            </div>
            <h1
              className={cn(
                "text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight",
                poppins.className,
              )}
            >
              Emergency Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Real-time overview of emergency department activity
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-1.5">
            <button
              onClick={refetch}
              className="inline-flex items-center justify-center min-h-11 w-11 bg-white border border-slate-200 rounded-xl shadow-xs hover:bg-slate-50 active:scale-95 transition-all"
              aria-label="Refresh emergency data"
            >
              <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm shadow-emerald-600/20 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold uppercase tracking-wider">
                Add Patient
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* ─── Stats Grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatCard
          label="Total Patients"
          value={totalPatients}
          icon={Users}
          color="blue"
          subtitle={`${waiting} waiting · ${inTreatment} in treatment`}
        />
        <StatCard
          label="Avg Wait Time"
          value={`${Math.round(avgWait)} min`}
          icon={Activity}
          color={avgWait > 30 ? "rose" : "emerald"}
          subtitle="From arrival to triage"
        />
        <StatCard
          label="Ambulance ETA"
          value={arrivals.incoming}
          icon={Ambulance}
          color="amber"
          subtitle={`${arrivals.within10} within 10 min`}
        />
        <StatCard
          label="Critical Patients"
          value={critical.count}
          icon={HeartPulse}
          color="rose"
          subtitle={`${critical.icuRequired} need ICU`}
        />
      </div>

      {/* ─── Tabs ────────────────────────────────────────────────── */}
      <Tabs defaultValue="census" className="space-y-4">
        <TabsList className="bg-slate-100 p-1 rounded-xl h-auto inline-flex gap-1">
          <TabsTrigger
            value="census"
            className="data-[state=active]:bg-white data-[state=active]:shadow-xs rounded-lg px-3.5 min-h-9 text-[11px] font-bold uppercase tracking-wide text-slate-600 data-[state=active]:text-slate-900 transition-all"
          >
            Census
          </TabsTrigger>
          <TabsTrigger
            value="critical"
            className="data-[state=active]:bg-white data-[state=active]:shadow-xs rounded-lg px-3.5 min-h-9 text-[11px] font-bold uppercase tracking-wide text-slate-600 data-[state=active]:text-slate-900 transition-all"
          >
            Critical
          </TabsTrigger>
          <TabsTrigger
            value="ambulance"
            className="data-[state=active]:bg-white data-[state=active]:shadow-xs rounded-lg px-3.5 min-h-9 text-[11px] font-bold uppercase tracking-wide text-slate-600 data-[state=active]:text-slate-900 transition-all"
          >
            Ambulance
          </TabsTrigger>
        </TabsList>

        <TabsContent value="census" className="mt-0">
          <PatientList
            patients={patients}
            loading={loading}
            onEdit={setEditingPatient}
            onDelete={deletePatient}
            onUpdate={updatePatient}
          />
        </TabsContent>
        <TabsContent value="critical" className="mt-0">
          <CriticalList patients={critical.list} loading={loading} />
        </TabsContent>
        <TabsContent value="ambulance" className="mt-0">
          <AmbulanceETA arrivals={arrivals.list} loading={loading} />
        </TabsContent>
      </Tabs>

      {/* ─── Modals ────────────────────────────────────────────────── */}
      <AddPatientModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSave={addPatient}
      />
      <EditPatientModal
        isOpen={!!editingPatient}
        patient={editingPatient}
        onClose={() => setEditingPatient(null)}
        onSave={updatePatient}
      />
    </div>
  );
}
