// app/center/dashboard/dashboards/PharmacyDashboard.tsx
"use client";

import { motion } from "framer-motion";
import { useDashboard } from "../DashboardContext";
import { Package, AlertTriangle, DollarSign, Users } from "lucide-react";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

import StatsCard from "./components/StatsCard";
import {
  DashboardPageHeader,
  StatChip,
} from "./components/DashboardPageHeader";

import { useSalesStats } from "./hooks/useSaleStats";
import { useLowStock } from "./hooks/useLowStock";
import { useExpiredDrugs } from "./hooks/useExpiredDrugs";
import ExpiryAlert from "./components/ExpiryAlert";
import LowStockAlert from "./components/LowStockAlert";

export default function PharmacyDashboard() {
  const { center } = useDashboard();
  const { expiredDrugs, loading: expiredLoading } = useExpiredDrugs(center?.id);
  const { lowStockItems } = useLowStock(center?.id);
  const { salesStats, loading: salesLoading } = useSalesStats(center?.id);

  const expired = expiredDrugs.filter((d) => d.status === "expired").length;
  const expiringSoon = expiredDrugs.filter(
    (d) => d.status === "expiring_soon",
  ).length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn("space-y-4 lg:space-y-6 pb-24", poppins.className)}
    >
      <DashboardPageHeader
        eyebrow={`Pharmacy${center?.centerName ? ` · ${center.centerName}` : ""}`}
        title="Pharmacy"
        subtitle="Live overview"
        onRefresh={() => window.location.reload()}
      />

      <div className="-mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
        <StatChip
          icon={DollarSign}
          label="Today"
          value={`₦${Number(salesStats.todayRevenue || 0).toLocaleString()}`}
          tone="emerald"
        />
        <StatChip
          icon={Package}
          label="Low stock"
          value={String(lowStockItems.length)}
          tone={lowStockItems.length > 0 ? "amber" : "emerald"}
        />
        <StatChip
          icon={AlertTriangle}
          label="Expired"
          value={String(expired)}
          tone={expired > 0 ? "rose" : "emerald"}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <StatsCard
          label="Today's Revenue"
          value={new Intl.NumberFormat("en-NG", {
            style: "currency",
            currency: "NGN",
            minimumFractionDigits: 0,
          }).format(salesStats.todayRevenue || 0)}
          change={salesStats.todayRevenue > 0 ? "Active" : "No sales"}
          icon={DollarSign}
          color="green"
          subtext={`${salesStats.todaySales || 0} transactions`}
          loading={salesLoading}
          trend={salesStats.todayRevenue > 0 ? "up" : "neutral"}
          index={0}
        />
        <StatsCard
          label="Expired Items"
          value={expired}
          change={`${expiringSoon} soon`}
          icon={AlertTriangle}
          color={expired > 0 ? "red" : "green"}
          subtext={`${expiredDrugs.length} total expiry`}
          loading={expiredLoading}
          trend={expired > 0 ? "down" : "neutral"}
          index={1}
        />
        <StatsCard
          label="Low Stock"
          value={lowStockItems.length}
          change={lowStockItems.length > 0 ? "Restock" : "Optimal"}
          icon={Package}
          color={lowStockItems.length > 0 ? "orange" : "green"}
          subtext="Below reorder level"
          loading={false}
          trend={lowStockItems.length > 0 ? "down" : "neutral"}
          index={2}
        />
        <StatsCard
          label="Total Customers"
          value={salesStats.totalCustomers || 0}
          change={salesStats.totalCustomers > 0 ? "Active" : "New"}
          icon={Users}
          color="blue"
          subtext="All time"
          loading={salesLoading}
          trend={salesStats.totalCustomers > 0 ? "up" : "neutral"}
          index={3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 md:gap-4">
        <ExpiryAlert expiredDrugs={expiredDrugs} loading={expiredLoading} />
        <LowStockAlert items={lowStockItems} />
      </div>
    </motion.div>
  );
}
