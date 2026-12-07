// app/center/dashboard/dashboards/DiagnosticLabDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import {
  FlaskConical,
  Clock,
  CheckCircle,
  Thermometer,
  Calendar,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useSampleCollection } from "./hooks/useSampleCollection";
import { useEquipmentStatus } from "./hooks/useEquipmentStatus";
import { useLabTests } from "./hooks/useLabTests";
import { useAppointmentStats } from "./hooks/useAppointmentStats";
import PendingTestsList from "./components/PendingTestsList";
import EquipmentStatus from "./components/EquipmentStatus";

export default function LabDashboard() {
  const { center } = useDashboard();
  const { tests, loading: testsLoading } = useLabTests(center?.id);
  const { equipment, loading: equipLoading } = useEquipmentStatus(center?.id);
  const { samples, loading: samplesLoading } = useSampleCollection(center?.id);
  const { stats: appointmentStats, loading: appointmentsLoading } =
    useAppointmentStats(center?.id);

  const delta =
    tests.completedYesterday > 0
      ? Math.round(
          ((tests.completedToday - tests.completedYesterday) /
            tests.completedYesterday) *
            100,
        )
      : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Diagnostic Lab${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Laboratory"
        subtitle="Live overview"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Clock}
          label="Pending"
          value={String(tests.pending)}
          tone={tests.pending > 20 ? "rose" : "amber"}
        />
        <StatChip
          icon={Calendar}
          label="Appointments"
          value={String(appointmentStats.total)}
          tone="blue"
        />
        <StatChip
          icon={CheckCircle}
          label="Done today"
          value={String(tests.completedToday)}
          tone="emerald"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Pending Tests"
          value={tests.pending}
          change={`${tests.urgent} urgent`}
          icon={Clock}
          color="amber"
          subtext="Awaiting processing"
          loading={testsLoading}
          trend={tests.pending > 20 ? "down" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Appointments"
          value={appointmentStats.total}
          change={`${appointmentStats.pending} pending`}
          icon={Calendar}
          color="purple"
          subtext="Scheduled today"
          loading={appointmentsLoading}
          trend="neutral"
          index={1}
        />
        <StatsCard
          label="Completed Today"
          value={tests.completedToday}
          change={`${delta >= 0 ? "+" : ""}${delta}%`}
          icon={CheckCircle}
          color="green"
          subtext="vs yesterday"
          loading={testsLoading}
          trend={
            tests.completedToday > tests.completedYesterday ? "up" : "down"
          }
          index={2}
        />
        <StatsCard
          label="Equipment"
          value={`${equipment.operational}/${equipment.total}`}
          change={`${equipment.maintenance} maint`}
          icon={Thermometer}
          color={equipment.operational === equipment.total ? "green" : "orange"}
          subtext="Operational units"
          loading={equipLoading}
          trend={equipment.operational === equipment.total ? "up" : "down"}
          index={3}
        />
        <StatsCard
          label="Samples Today"
          value={samples.today}
          change={`${samples.pending} pending`}
          icon={FlaskConical}
          color="blue"
          subtext="Collected today"
          loading={samplesLoading}
          trend={samples.today > samples.yesterday ? "up" : "down"}
          index={4}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <PendingTestsList tests={tests.list} loading={testsLoading} />
        <EquipmentStatus equipment={equipment.list} loading={equipLoading} />
      </div>
    </motion.div>
  );
}
