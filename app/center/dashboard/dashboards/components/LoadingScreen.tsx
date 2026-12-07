// app/center/dashboard/components/LoadingScreen.tsx
"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { cn } from "@/app/utils/utils";
import { poppins } from "@/app/utils/constants";

export default function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 bg-[#F8FAFC] flex items-center justify-center px-6">
      <div className="w-full max-w-sm">
        {/* ─── Logo ──────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="flex justify-center mb-6"
        >
          <div className="relative">
            {/* Soft emerald glow */}
            <div className="absolute inset-0 rounded-3xl bg-emerald-500/25 blur-2xl" />

            {/* Pulsing disc */}
            <motion.div
              animate={{ scale: [1, 1.04, 1] }}
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="relative w-20 h-20 rounded-3xl bg-white border border-slate-200/70 shadow-lg shadow-emerald-500/10 flex items-center justify-center overflow-hidden"
            >
              <Image
                src="/logo.png"
                alt="Doza"
                width={52}
                height={52}
                className="object-contain"
                priority
              />
            </motion.div>
          </div>
        </motion.div>

        {/* ─── Wordmark ──────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="text-center"
        >
          <div className="flex items-center justify-center gap-2 mb-1.5">
            <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.15em]">
              Doza Center
            </span>
          </div>
          <h1
            className={cn(
              "text-2xl font-bold text-slate-900 tracking-tight leading-tight",
              poppins.className,
            )}
          >
            Loading Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Preparing your center insights…
          </p>
        </motion.div>

        {/* ─── Indeterminate progress bar ────────────────────── */}
        <div className="mt-6 h-1 bg-slate-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full w-1/2 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
            initial={{ x: "-100%" }}
            animate={{ x: "200%" }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        </div>

        {/* ─── Skeleton preview (mirrors dashboard layout) ───── */}
        <div className="mt-8 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0.4 }}
                animate={{ opacity: [0.4, 0.85, 0.4] }}
                transition={{
                  duration: 1.6,
                  repeat: Infinity,
                  delay: i * 0.15,
                  ease: "easeInOut",
                }}
                className="h-14 bg-white rounded-xl border border-slate-200/70 shadow-xs"
              />
            ))}
          </div>
          <motion.div
            initial={{ opacity: 0.4 }}
            animate={{ opacity: [0.4, 0.85, 0.4] }}
            transition={{
              duration: 1.6,
              repeat: Infinity,
              delay: 0.5,
              ease: "easeInOut",
            }}
            className="h-20 bg-white rounded-xl border border-slate-200/70 shadow-xs"
          />
        </div>
      </div>
    </div>
  );
}
