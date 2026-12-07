// app/center/dashboard/dashboards/ClinicDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import { Calendar, Users, Activity, FileText } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useVitals } from "./hooks/useVitals";
import { usePrescriptions } from "./hooks/usePrescriptions";
import { usePatientCheckIns } from "./hooks/usePatientCheckIns";
import { useAppointments } from "./hooks/useAppointments";
import TodayAppointments from "./components/TodaysAppointments";
import RecentVitals from "./components/RecentVitals";
import PendingPrescriptions from "./components/PendingPrescriptions";

export default function ClinicDashboard() {
  const { center } = useDashboard();
  const today = new Date().toISOString().split("T")[0];

  const { appointments, loading: aptLoading } = useAppointments({
    date: today,
  });
  const { checkIns, loading: checkLoading } = usePatientCheckIns(center?.id);
  const { vitals, loading: vitalsLoading } = useVitals(center?.id);
  const { prescriptions, loading: rxLoading } = usePrescriptions(center?.id);

  const total = appointments.length;
  const checkedIn = appointments.filter(
    (a: any) => a.status === "checked-in",
  ).length;
  const noShow = appointments.filter((a: any) => a.status === "no-show").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Clinic${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Clinic"
        subtitle="Today's flow"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Calendar}
          label="Booked"
          value={String(total)}
          tone="blue"
        />
        <StatChip
          icon={Users}
          label="Checked in"
          value={String(checkedIn)}
          tone="emerald"
        />
        <StatChip
          icon={FileText}
          label="Rx pending"
          value={String(prescriptions.pending || 0)}
          tone={prescriptions.pending > 10 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Appointments"
          value={total}
          change={`${checkedIn} in`}
          icon={Calendar}
          color="blue"
          subtext={`${noShow} no-show`}
          loading={aptLoading}
          trend={total > 0 ? "up" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Checked In"
          value={checkIns.current}
          change={`${checkIns.waiting} waiting`}
          icon={Users}
          color="green"
          subtext={`Avg ${checkIns.avgWaitTime}m wait`}
          loading={checkLoading}
          trend={checkIns.waiting < 5 ? "up" : "down"}
          index={1}
        />
        <StatsCard
          label="Vitals Recorded"
          value={vitals.today}
          change={`${vitals.change || 0}%`}
          icon={Activity}
          color="purple"
          subtext="Today"
          loading={vitalsLoading}
          trend={vitals.today > 0 ? "up" : "down"}
          index={2}
        />
        <StatsCard
          label="Rx Pending"
          value={prescriptions.pending}
          change={`${prescriptions.urgent} urgent`}
          icon={FileText}
          color={prescriptions.pending > 10 ? "amber" : "green"}
          subtext="Awaiting pickup"
          loading={rxLoading}
          trend={prescriptions.pending > 15 ? "down" : "neutral"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <TodayAppointments appointments={appointments} loading={aptLoading} />
        <RecentVitals vitals={vitals.recent} loading={vitalsLoading} />
      </div>
      <PendingPrescriptions
        prescriptions={prescriptions.list}
        loading={rxLoading}
      />
    </motion.div>
  );
}
