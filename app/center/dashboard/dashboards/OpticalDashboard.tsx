// app/center/dashboard/dashboards/OpticalDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import { Glasses, Eye, Package, Clock } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useLensOrders } from "./hooks/useLensOrders";
import { useEyeExams } from "./hooks/useEyeExams";
import { useOpticalInventory } from "./hooks/useOpticalInventory";
import { useAppointments } from "./hooks/useAppointments";
import FrameInventory from "./components/FrameInventory";
import EyeExamSchedule from "./components/EyeExamSchedule";
import LensOrderStatus from "./components/LensOrderStatus";

export default function OpticalDashboard() {
  const { center } = useDashboard();
  const { inventory, loading: invLoading } = useOpticalInventory(center?.id);
  const { exams, loading: examLoading } = useEyeExams(center?.id);
  const { orders, loading: orderLoading } = useLensOrders(center?.id);
  const { appointments, loading: aptLoading } = useAppointments({
    serviceType: "optical",
  });

  const fittingsToday = appointments.length;
  const avgFittingTime =
    fittingsToday > 0
      ? Math.round(
          appointments.reduce((sum, a: any) => sum + (a.duration || 20), 0) /
            fittingsToday,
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
        eyebrow={`Optical${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Optical Center"
        subtitle="Live overview"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={Glasses}
          label="Frames"
          value={String(inventory.totalFrames)}
          tone="blue"
        />
        <StatChip
          icon={Eye}
          label="Exams"
          value={String(exams.today)}
          tone="emerald"
        />
        <StatChip
          icon={Package}
          label="Orders"
          value={String(orders.pending)}
          tone={orders.pending > 10 ? "amber" : "emerald"}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Frames in Stock"
          value={inventory.totalFrames}
          change={`${inventory.lowStock} low`}
          icon={Glasses}
          color="blue"
          subtext={`${inventory.models} models`}
          loading={invLoading}
          trend={inventory.lowStock > 5 ? "down" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Eye Exams Today"
          value={exams.today}
          change={`${exams.completed} done`}
          icon={Eye}
          color="purple"
          subtext={`${exams.scheduled} scheduled`}
          loading={examLoading}
          trend={exams.completed > exams.scheduled * 0.7 ? "up" : "neutral"}
          index={1}
        />
        <StatsCard
          label="Lens Orders"
          value={orders.pending}
          change={`${orders.processing} processing`}
          icon={Package}
          color="amber"
          subtext={`${orders.ready} ready`}
          loading={orderLoading}
          trend={orders.pending > 10 ? "down" : "neutral"}
          index={2}
        />
        <StatsCard
          label="Avg. Fitting"
          value={`${avgFittingTime} min`}
          change={`${fittingsToday} today`}
          icon={Clock}
          color="green"
          subtext="Per patient"
          loading={aptLoading}
          trend={avgFittingTime < 20 ? "up" : "down"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <FrameInventory items={inventory.frames} loading={invLoading} />
        <EyeExamSchedule exams={exams.upcoming} loading={examLoading} />
      </div>
      <LensOrderStatus orders={orders.list} loading={orderLoading} />
    </motion.div>
  );
}
