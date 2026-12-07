// app/center/dashboard/components/CenterSetupPrompt.tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { useDashboard } from "../DashboardContext";
import { motion } from "framer-motion";
import {
  ChevronRight,
  MapPin,
  Image as ImageIcon,
  Clock,
  Phone,
  X,
  Check,
  ClipboardList,
} from "lucide-react";

type Field = {
  key: string;
  label: string;
  description: string;
  icon: any;
  panelId: string;
  panelName: string;
  isDone: (c: any) => boolean;
};

const FIELDS: Field[] = [
  {
    key: "logo",
    label: "Upload your logo",
    description: "So patients recognize you",
    icon: ImageIcon,
    panelId: "center-profile",
    panelName: "Center Profile",
    isDone: (c) => !!c?.logo,
  },
  {
    key: "location",
    label: "Pin your location",
    description: "Show on the Doza map",
    icon: MapPin,
    panelId: "center-profile",
    panelName: "Center Profile",
    isDone: (c) => {
      const lat = Number(c?.location?.lat);
      const lng = Number(c?.location?.lng);
      return (
        Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)
      );
    },
  },
  {
    key: "address",
    label: "Add your address",
    description: "Appears on your public profile",
    icon: MapPin,
    panelId: "center-profile",
    panelName: "Center Profile",
    isDone: (c) => {
      const a = c?.location?.address || c?.address || "";
      return typeof a === "string" && a.trim() !== "" && a !== "Loading...";
    },
  },
  {
    key: "phone",
    label: "Add a phone number",
    description: "Let patients call you",
    icon: Phone,
    panelId: "center-profile",
    panelName: "Center Profile",
    isDone: (c) => {
      const p = c?.contact?.phone || c?.phone || "";
      return typeof p === "string" && p.trim() !== "" && p !== "Loading...";
    },
  },
  {
    key: "hours",
    label: "Set operating hours",
    description: "Show when you're open",
    icon: Clock,
    panelId: "facility-services",
    panelName: "Facility & Services",
    isDone: (c) => {
      const o = c?.operatingHours;
      return !!o?.opening && !!o?.closing && o.opening !== o.closing;
    },
  },
];

export function CenterSetupPrompt() {
  const { center, user, navigateToPanel, setCenter } = useDashboard();
  const [dismissed, setDismissed] = useState(false);
  const lastFetchedIdRef = useRef<string | null>(null);

  const centerId = center?.id;
  const userId = (user as any)?.id;

  const storageKey = centerId
    ? `center:setup-prompt:dismissed:${centerId}`
    : null;

  useEffect(() => {
    if (!storageKey) {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(sessionStorage.getItem(storageKey) === "true");
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  const handleDismiss = () => {
    setDismissed(true);
    if (storageKey) {
      try {
        sessionStorage.setItem(storageKey, "true");
      } catch {}
    }
  };

  // Fetch fresh center ONCE per session per center-id.
  // Always merge the response into context via a functional update
  // so we never overwrite a just-saved PATCH with a stale GET response.
  useEffect(() => {
    if (!centerId || !userId || centerId === "1") return;
    if (lastFetchedIdRef.current === centerId) return;
    lastFetchedIdRef.current = centerId;

    let cancelled = false;
    fetch(`/api/centers/${centerId}`, {
      headers: { "x-user-id": userId },
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (data?.success && data.data && typeof setCenter === "function") {
          setCenter({ ...center, ...data.data } as any);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [centerId, userId, setCenter]);

  // Source of truth is the context. If the dashboard seeds the context
  // correctly on login (from Firebase) or the fetch above hydrates it,
  // this reflects the saved values.
  const effective = center;

  if (!effective || dismissed) return null;

  const fieldsWithStatus = FIELDS.map((f) => ({
    ...f,
    done: f.isDone(effective),
  }));
  const missing = fieldsWithStatus.filter((f) => !f.done);
  const completed = fieldsWithStatus.length - missing.length;
  const total = fieldsWithStatus.length;

  if (missing.length === 0) return null;

  const pct = Math.round((completed / total) * 100);

  return (
    <motion.section
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="relative bg-gradient-to-br from-emerald-50 via-teal-50/40 to-emerald-50/30 border border-emerald-200 rounded-2xl mb-5 overflow-hidden shadow-sm"
    >
      <div
        aria-hidden
        className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-emerald-200/30 blur-3xl pointer-events-none"
      />

      <div className="relative px-4 pt-4 pb-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 shadow-sm">
            <ClipboardList className="w-5 h-5 text-emerald-700" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-slate-900">
                Complete your profile
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[10px] font-bold text-emerald-700 uppercase tracking-wider tabular-nums">
                {completed}/{total} done
              </span>
            </div>
            <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
              Finish these steps to appear on the Doza map.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Dismiss"
            className="shrink-0 -mt-1 -mr-1 p-2 rounded-lg text-emerald-700/60 hover:text-emerald-700 hover:bg-emerald-100/60 transition-colors min-h-9 min-w-9 inline-flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-emerald-100 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-emerald-600"
            />
          </div>
          <span className="text-[10px] font-bold text-emerald-800 tabular-nums shrink-0">
            {pct}%
          </span>
        </div>
      </div>

      <div className="relative px-4 pb-4 space-y-1">
        {fieldsWithStatus.map((f, i) => {
          const Icon = f.icon;

          if (f.done) {
            return (
              <motion.div
                key={f.key}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-2.5 px-3 py-2 bg-white/40 border border-emerald-100/60 rounded-xl"
              >
                <div className="w-7 h-7 rounded-lg bg-emerald-500 flex items-center justify-center shrink-0 shadow-sm shadow-emerald-500/30">
                  <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />
                </div>
                <p className="flex-1 text-xs font-semibold text-emerald-800/60 line-through decoration-emerald-400/60 truncate">
                  {f.label}
                </p>
              </motion.div>
            );
          }

          return (
            <motion.button
              key={f.key}
              type="button"
              onClick={() => navigateToPanel(f.panelId, f.panelName)}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.03 }}
              className="group w-full text-left flex items-center gap-2.5 px-3 py-2.5 bg-white hover:bg-emerald-50/60 border border-emerald-100 hover:border-emerald-300 rounded-xl transition-all active:scale-[0.99]"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-50 group-hover:bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0 transition-colors">
                <Icon className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate group-hover:text-emerald-900 transition-colors">
                  {f.label}
                </p>
                <p className="text-[10px] text-slate-500 truncate">
                  {f.description}
                </p>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-emerald-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 shrink-0 transition-all" />
            </motion.button>
          );
        })}
      </div>
    </motion.section>
  );
}
