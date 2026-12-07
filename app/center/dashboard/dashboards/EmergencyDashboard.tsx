// app/center/dashboard/dashboards/EmergencyDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import { Ambulance, Clock, Users, HeartPulse } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useAmbulanceArrivals } from "./hooks/useAmbulanceArrivals";
import { useCriticalPatients } from "./hooks/useCriticalPatients";
import { useEmergencyCensus } from "./hooks/useEmergencyCensus";
import EmergencyCensus from "./components/EmergencyCensus";
import AmbulanceETA from "./components/AmbulanceETA";
import CriticalList from "./components/CriticalList";

export default function EmergencyDashboard() {
  const { center } = useDashboard();
  const { census, loading: censusLoading } = useEmergencyCensus(center?.id);
  const { arrivals, loading: arrivalLoading } = useAmbulanceArrivals(
    center?.id,
  );
  const { critical, loading: criticalLoading } = useCriticalPatients(
    center?.id,
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Emergency${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Emergency"
        subtitle="Live triage"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Users}
          label="Census"
          value={`${census.current}/${census.capacity}`}
          tone={
            census.capacity > 0 && census.current / census.capacity > 0.8
              ? "rose"
              : "emerald"
          }
        />
        <StatChip
          icon={Clock}
          label="Avg wait"
          value={`${census.avgWaitTime}m`}
          tone={census.avgWaitTime > 45 ? "rose" : "emerald"}
        />
        <StatChip
          icon={Ambulance}
          label="Incoming"
          value={String(arrivals.incoming)}
          tone="amber"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="ER Census"
          value={`${census.current}/${census.capacity}`}
          change={`${census.waiting} waiting`}
          icon={Users}
          color={
            census.capacity > 0 && census.current / census.capacity > 0.8
              ? "red"
              : "blue"
          }
          subtext={`${census.boarding} boarding`}
          loading={censusLoading}
          trend={census.current > census.capacity * 0.9 ? "down" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Avg Wait"
          value={`${census.avgWaitTime} min`}
          change={`${census.waitTimeChange > 0 ? "+" : ""}${census.waitTimeChange}m`}
          icon={Clock}
          color={census.avgWaitTime > 45 ? "red" : "green"}
          subtext="Arrival → bed"
          loading={censusLoading}
          trend={census.avgWaitTime < 30 ? "up" : "down"}
          index={1}
        />
        <StatsCard
          label="Ambulance ETA"
          value={arrivals.incoming}
          change={`${arrivals.within10} <10m`}
          icon={Ambulance}
          color="amber"
          subtext="Incoming patients"
          loading={arrivalLoading}
          trend={arrivals.incoming > arrivals.avg ? "down" : "neutral"}
          index={2}
        />
        <StatsCard
          label="Critical"
          value={critical.count}
          change={`${critical.icuRequired} ICU`}
          icon={HeartPulse}
          color="red"
          subtext="Immediate attention"
          loading={criticalLoading}
          trend={critical.count > 5 ? "down" : "neutral"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <EmergencyCensus patients={census.patients} loading={censusLoading} />
        <AmbulanceETA arrivals={arrivals.list} loading={arrivalLoading} />
      </div>
      <CriticalList patients={critical.list} loading={criticalLoading} />
    </motion.div>
  );
}
