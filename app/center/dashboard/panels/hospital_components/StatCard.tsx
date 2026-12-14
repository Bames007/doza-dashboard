// app/center/dashboard/components/patient_panel/StatCard.tsx
import { motion } from "framer-motion";
import { cn } from "@/app/utils/utils";
import { bebasNeue } from "@/app/utils/constants";

interface StatCardProps {
  label: string;
  value: number;
  icon: any;
  color: "emerald" | "blue" | "purple" | "rose" | "amber" | "teal";
}

const spring = { type: "spring", stiffness: 200, damping: 25 } as const;

const colorMap: Record<string, string> = {
  emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
  blue: "bg-blue-50 text-blue-600 border-blue-100",
  purple: "bg-purple-50 text-purple-600 border-purple-100",
  rose: "bg-rose-50 text-rose-600 border-rose-100",
  amber: "bg-amber-50 text-amber-600 border-amber-100",
  teal: "bg-teal-50 text-teal-600 border-teal-100",
};

export default function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: StatCardProps) {
  const tone = colorMap[color] || colorMap.emerald;

  return (
    <motion.div
      whileHover={{ y: -2, transition: spring }}
      className={cn(
        "bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs",
        "hover:shadow-md hover:border-slate-300/80",
        "transition-[box-shadow,border-color]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate">
            {label}
          </p>
          <p
            className={cn(
              "text-2xl md:text-3xl font-bold text-slate-900 tabular-nums leading-none tracking-tighter mt-1",
              bebasNeue.className,
            )}
          >
            {typeof value === "number" ? value.toLocaleString() : value}
          </p>
        </div>
        <div
          className={cn(
            "w-9 h-9 rounded-xl border flex items-center justify-center shrink-0",
            "transition-transform duration-200 hover:scale-105",
            tone,
          )}
        >
          <Icon className="w-4 h-4" aria-hidden="true" />
        </div>
      </div>
    </motion.div>
  );
}
