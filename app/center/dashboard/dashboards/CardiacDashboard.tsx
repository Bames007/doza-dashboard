// app/center/dashboard/dashboards/CardiacDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import { Heart, Activity, Bed, AlertCircle } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useECGSchedule } from "./hooks/useECGSchedule";
import { useCathLab } from "./hooks/useCathLab";
import { useProcedures } from "./hooks/useProcedures";
import { useCardiacICU } from "./hooks/useCardiacICU";
import CardiacICUStatus from "./components/CardiacICUStatus";
import CathLabSchedule from "./components/CathLabSchedule";
import ECGQueue from "./components/ECGQueue";

export default function CardiacDashboard() {
  const { center } = useDashboard();
  const { icu, loading: icuLoading } = useCardiacICU(center?.id);
  const { procedures, loading: procLoading } = useProcedures(center?.id);
  const { ecg, loading: ecgLoading } = useECGSchedule(center?.id);
  const { cathLab, loading: cathLoading } = useCathLab(center?.id);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Cardiac${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Cardiac Center"
        subtitle="Live operations"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Bed}
          label="ICU"
          value={`${icu.occupied}/${icu.total}`}
          tone={
            icu.total > 0 && icu.occupied / icu.total > 0.9 ? "rose" : "emerald"
          }
        />
        <StatChip
          icon={Heart}
          label="Procedures"
          value={String(procedures.today)}
          tone="emerald"
        />
        <StatChip
          icon={Activity}
          label="ECG queue"
          value={String(ecg.waiting)}
          tone={ecg.waiting > 5 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Cardiac ICU"
          value={`${icu.occupied}/${icu.total}`}
          change={`${icu.ventilated} vent`}
          icon={Bed}
          color={
            icu.total > 0 && icu.occupied / icu.total > 0.9 ? "red" : "purple"
          }
          subtext={`${icu.available} available`}
          loading={icuLoading}
          trend={icu.available === 0 ? "down" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Procedures Today"
          value={procedures.today}
          change={`${procedures.completed} done`}
          icon={Heart}
          color="green"
          subtext={`${procedures.scheduled} scheduled`}
          loading={procLoading}
          trend={
            procedures.completed > procedures.today * 0.6 ? "up" : "neutral"
          }
          index={1}
        />
        <StatsCard
          label="ECG Queue"
          value={ecg.waiting}
          change={`Avg ${ecg.avgWaitTime}m`}
          icon={Activity}
          color={ecg.waiting > 5 ? "amber" : "green"}
          subtext="Pending tests"
          loading={ecgLoading}
          trend={ecg.waiting < 3 ? "up" : "down"}
          index={2}
        />
        <StatsCard
          label="Cath Lab"
          value={`${cathLab.inUse}/${cathLab.total}`}
          change={`${cathLab.nextCase} next`}
          icon={AlertCircle}
          color={cathLab.inUse === cathLab.total ? "red" : "blue"}
          subtext={`${cathLab.available} available`}
          loading={cathLoading}
          trend={cathLab.inUse === cathLab.total ? "down" : "neutral"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <CardiacICUStatus patients={icu.patients} loading={icuLoading} />
        <CathLabSchedule
          procedures={cathLab.procedures}
          loading={cathLoading}
        />
      </div>
      <ECGQueue queue={ecg.queue} loading={ecgLoading} />
    </motion.div>
  );
}
