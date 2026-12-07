// app/center/dashboard/panels/DozaRequestsPanel.tsx
"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useDashboard } from "../DashboardContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  Calendar,
  Phone,
  Clock,
  CheckCircle,
  XCircle,
  Truck,
  MapPin,
  AlertCircle,
  RefreshCw,
  X,
  Eye,
  ArrowUpRight,
  Store,
  FlaskConical,
  Inbox,
  Package,
  DollarSign,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue, poppins } from "@/app/constants/constants";

type RequestType = "consultation" | "prescription" | "test";
type Source = "order" | "appointment" | "test";
type NormalizedStatus = "pending" | "scheduled" | "completed" | "cancelled";

interface DozaRequest {
  id: string;
  source: Source;
  type: RequestType;
  title: string;
  patientName: string;
  patientPhone?: string;
  patientEmail?: string;
  dozaUserId?: string;
  status: NormalizedStatus;
  rawStatus: string;
  viewedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  notes?: string;
  startTime?: string;
  endTime?: string;
  medication?: string;
  quantity?: number;
  unit?: string;
  testName?: string;
  fulfillmentMethod?: "pickup" | "delivery";
  deliveryAddress?: string;
  items?: Array<{
    name: string;
    quantity: number;
    price: number;
    unit?: string;
  }>;
  total?: number;
  receiptNumber?: string;
  responseNotes?: string;
}

interface Stats {
  pending: number;
  scheduled: number;
  completed: number;
  cancelled: number;
  orders: number;
  appointments: number;
  tests: number;
  total: number;
}

const EMPTY_STATS: Stats = {
  pending: 0,
  scheduled: 0,
  completed: 0,
  cancelled: 0,
  orders: 0,
  appointments: 0,
  tests: 0,
  total: 0,
};

const statusStyle = (status: NormalizedStatus) => {
  switch (status) {
    case "pending":
      return {
        badge: "bg-amber-50 text-amber-700 border-amber-200",
        dot: "bg-amber-500",
      };
    case "scheduled":
      return {
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
        dot: "bg-emerald-500",
      };
    case "completed":
      return {
        badge: "bg-sky-50 text-sky-700 border-sky-200",
        dot: "bg-sky-500",
      };
    case "cancelled":
      return {
        badge: "bg-rose-50 text-rose-700 border-rose-200",
        dot: "bg-rose-500",
      };
  }
};

const sourceStyle = (source: Source) => {
  switch (source) {
    case "order":
      return {
        icon: Package,
        label: "Order",
        chip: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
    case "appointment":
      return {
        icon: Calendar,
        label: "Booking",
        chip: "bg-blue-50 text-blue-700 border-blue-200",
      };
    case "test":
      return {
        icon: FlaskConical,
        label: "Test",
        chip: "bg-amber-50 text-amber-700 border-amber-200",
      };
  }
};

const isUnviewedPending = (r: DozaRequest) =>
  !r.viewedAt && r.status !== "completed" && r.status !== "cancelled";

function EmptyState({ tab }: { tab: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="col-span-full bg-white border border-slate-200/70 shadow-xs rounded-2xl p-12 md:p-16 text-center"
    >
      <div className="w-14 h-14 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-4">
        <Inbox className="w-6 h-6 text-emerald-600" />
      </div>
      <p className="text-base font-bold text-slate-900">
        {tab === "all" ? "No incoming requests" : `No ${tab} requests`}
      </p>
      <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto">
        {tab === "all"
          ? "When Doza users book appointments, order medication, or request lab tests, they'll appear here."
          : "Requests of this type will appear here as users send them in."}
      </p>
    </motion.div>
  );
}

function SkeletonLoader() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="bg-white rounded-2xl p-4 border border-slate-200/70 shadow-xs animate-pulse"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/3 bg-slate-100 rounded" />
              <div className="h-2.5 w-1/3 bg-slate-50 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function DozaRequestsPanel() {
  const { center, user } = useDashboard();
  const [requests, setRequests] = useState<DozaRequest[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"all" | Source>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [modalData, setModalData] = useState<{
    requestId: string;
    action: "accept" | "reject";
    patientName: string;
    source: Source;
  } | null>(null);
  const [modalNotes, setModalNotes] = useState("");

  const centerId = center?.id;

  const fetchRequests = useCallback(async () => {
    if (!centerId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/centers/${centerId}/doza-requests`, {
        headers: {
          "x-user-id": user?.id || "",
          "x-user-name": (user as any)?.fullName || "Unknown",
          "x-user-role": (user as any)?.role || "staff",
        },
        credentials: "include",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRequests(data.data || []);
      setStats(data.stats || EMPTY_STATS);
    } catch (err: any) {
      setError(err.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }, [centerId, user?.id, (user as any)?.fullName, (user as any)?.role]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const markSeen = async (requestId: string) => {
    if (!centerId) return;
    setActionLoading(requestId);
    try {
      const res = await fetch(`/api/centers/${centerId}/doza-requests`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user?.id || "",
          "x-user-name": (user as any)?.fullName || "Unknown",
          "x-user-role": (user as any)?.role || "staff",
        },
        credentials: "include",
        body: JSON.stringify({ requestId, action: "view" }),
      });
      if (!res.ok) throw new Error("Failed to mark as seen");
      setRequests((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, viewedAt: new Date().toISOString() } : r,
        ),
      );
      setStats((prev) => ({ ...prev, pending: Math.max(0, prev.pending - 1) }));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleAction = async () => {
    if (!modalData || !centerId) return;
    const { requestId, action } = modalData;
    setActionLoading(requestId);
    try {
      const res = await fetch(`/api/centers/${centerId}/doza-requests`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user?.id || "",
          "x-user-name": (user as any)?.fullName || "Unknown",
          "x-user-role": (user as any)?.role || "staff",
        },
        credentials: "include",
        body: JSON.stringify({ requestId, action, notes: modalNotes }),
      });
      if (!res.ok) throw new Error("Failed to update request");
      setModalData(null);
      setModalNotes("");
      await fetchRequests();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = useMemo(() => {
    if (tab === "all") return requests;
    return requests.filter((r) => r.source === tab);
  }, [requests, tab]);

  const tabs: Array<{
    id: "all" | Source;
    label: string;
    count: number;
    icon: any;
  }> = [
    { id: "all", label: "All", count: stats.total, icon: Inbox },
    { id: "order", label: "Orders", count: stats.orders, icon: Package },
    {
      id: "appointment",
      label: "Bookings",
      count: stats.appointments,
      icon: Calendar,
    },
    { id: "test", label: "Tests", count: stats.tests, icon: FlaskConical },
  ];

  const centerType = center?.centerType || "medical_center";

  return (
    <div
      className={cn(
        "min-h-screen bg-[#F8FAFC] pb-24 pt-3 md:pt-6",
        poppins.className,
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        {/* ─── Header ──────────────────────────────────────────── */}
        <header className="pt-1 lg:pt-2 mb-4 md:mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1.5 min-w-0">
                <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-[10px] md:text-[11px] font-bold text-emerald-600 uppercase tracking-[0.15em] truncate">
                  Doza Network · {centerType.replace(/_/g, " ")}
                </span>
                {stats.pending > 0 && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full shrink-0">
                    <span className="relative flex w-1.5 h-1.5">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75 animate-ping" />
                      <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-amber-500" />
                    </span>
                    {stats.pending} new
                  </span>
                )}
              </div>
              <h1
                className={cn(
                  "text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight",
                  poppins.className,
                )}
              >
                Incoming Requests
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Accept bookings, prepare orders, and approve lab tests
              </p>
            </div>

            <button
              onClick={fetchRequests}
              disabled={loading}
              className="shrink-0 inline-flex items-center justify-center min-h-11 w-11 bg-white border border-slate-200 rounded-xl shadow-xs hover:bg-slate-50 active:scale-95 transition-all disabled:opacity-50"
              aria-label="Refresh"
            >
              <RefreshCw
                className={cn(
                  "w-3.5 h-3.5 text-slate-600",
                  loading && "animate-spin",
                )}
              />
            </button>
          </div>

          {/* Tabs */}
          <div className="-mx-4 sm:-mx-6 lg:mx-0 px-4 sm:px-6 lg:px-0 mt-3 md:mt-4 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 min-h-9 px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wide transition-all whitespace-nowrap",
                    active
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                  <span
                    className={cn(
                      "ml-0.5 text-[9px] md:text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>
        </header>
        {/* Content */}
        {loading ? (
          <SkeletonLoader />
        ) : error ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center max-w-md mx-auto"
            role="alert"
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-100 flex items-center justify-center mx-auto mb-3">
              <AlertCircle className="w-6 h-6 text-rose-600" />
            </div>
            <p className="text-sm font-bold text-rose-800">
              Couldn&apos;t load requests
            </p>
            <p className="text-xs text-rose-700/80 mt-1">{error}</p>
            <button
              onClick={fetchRequests}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </motion.div>
        ) : filtered.length === 0 ? (
          <div className="grid grid-cols-1">
            <EmptyState tab={tab} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
            {filtered.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                expanded={expandedId === req.id}
                onToggle={() =>
                  setExpandedId(expandedId === req.id ? null : req.id)
                }
                onMarkSeen={() => markSeen(req.id)}
                onAccept={() =>
                  setModalData({
                    requestId: req.id,
                    action: "accept",
                    patientName: req.patientName,
                    source: req.source,
                  })
                }
                onReject={() =>
                  setModalData({
                    requestId: req.id,
                    action: "reject",
                    patientName: req.patientName,
                    source: req.source,
                  })
                }
                loading={actionLoading === req.id}
              />
            ))}
          </div>
        )}

        {/* Action modal — unchanged */}
        <AnimatePresence>
          {modalData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-[100] sm:p-4"
              onClick={() => setModalData(null)}
            >
              <motion.div
                initial={{ y: 40, scale: 0.98 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 40, scale: 0.98 }}
                transition={{ type: "spring", damping: 28, stiffness: 240 }}
                className="bg-white rounded-t-3xl sm:rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="sm:hidden pt-2 pb-1 flex justify-center">
                  <div className="w-10 h-1 bg-slate-200 rounded-full" />
                </div>
                <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3
                      className={cn(
                        "text-base sm:text-lg font-bold text-slate-900",
                        bebasNeue.className,
                      )}
                    >
                      {modalData.action === "accept"
                        ? "Accept request"
                        : "Decline request"}
                    </h3>
                    <p className="text-[10px] text-slate-500 mt-0.5">
                      {modalData.patientName} · {modalData.source}
                    </p>
                  </div>
                  <button
                    onClick={() => setModalData(null)}
                    className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4 text-slate-500" />
                  </button>
                </div>
                <div className="p-4 sm:p-5">
                  <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                    {modalData.action === "accept"
                      ? "Note to patient (optional)"
                      : "Reason for declining (optional)"}
                  </label>
                  <textarea
                    value={modalNotes}
                    onChange={(e) => setModalNotes(e.target.value)}
                    rows={3}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 outline-none resize-none"
                    placeholder={
                      modalData.action === "accept"
                        ? "e.g., Ready for pickup in 30 minutes"
                        : "e.g., Fully booked for that day"
                    }
                    autoFocus
                  />
                </div>
                <div className="border-t border-slate-100 p-4 sm:p-5 flex flex-col-reverse sm:flex-row gap-2">
                  <button
                    onClick={() => setModalData(null)}
                    className="w-full sm:flex-1 min-h-11 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAction}
                    disabled={actionLoading === modalData.requestId}
                    className={cn(
                      "w-full sm:flex-1 min-h-11 text-white rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wide transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm",
                      modalData.action === "accept"
                        ? "bg-emerald-600 hover:bg-emerald-700"
                        : "bg-rose-600 hover:bg-rose-700",
                    )}
                  >
                    {/* … unchanged icon + label logic … */}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─── Request card — unchanged structure ─────────────
function RequestCard({
  request,
  expanded,
  onToggle,
  onMarkSeen,
  onAccept,
  onReject,
  loading,
}: {
  request: DozaRequest;
  expanded: boolean;
  onToggle: () => void;
  onMarkSeen: () => void;
  onAccept: () => void;
  onReject: () => void;
  loading: boolean;
}) {
  const isNew = isUnviewedPending(request);
  const style = statusStyle(request.status);
  const src = sourceStyle(request.source);
  const SrcIcon = src.icon;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 200, damping: 25 }}
      className={cn(
        "bg-white rounded-2xl border transition-all overflow-hidden h-fit",
        isNew
          ? "border-amber-200 shadow-sm shadow-amber-100"
          : expanded
            ? "border-emerald-200 shadow-sm"
            : "border-slate-200/70 hover:shadow-md",
      )}
    >
      <div className="p-3.5 md:p-4 cursor-pointer" onClick={onToggle}>
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "w-10 h-10 md:w-11 md:h-11 rounded-xl flex items-center justify-center shrink-0 border",
              src.chip,
            )}
          >
            <SrcIcon className="w-4 h-4 md:w-5 md:h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={cn(
                      "text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border",
                      src.chip,
                    )}
                  >
                    {src.label}
                  </span>
                  {isNew && (
                    <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-500 text-white">
                      New
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-bold text-slate-900 truncate mt-1">
                  {request.title}
                </h3>
                <p className="text-[11px] text-slate-600 truncate mt-0.5">
                  {request.patientName}
                  {request.medication ? ` · ${request.medication}` : ""}
                  {request.testName ? ` · ${request.testName}` : ""}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0",
                  style.badge,
                )}
              >
                <span className={cn("w-1.5 h-1.5 rounded-full", style.dot)} />
                {request.status}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-slate-500 mt-1">
              {request.patientPhone && (
                <a
                  href={`tel:${request.patientPhone}`}
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-1 hover:text-emerald-600 transition-colors"
                >
                  <Phone className="w-2.5 h-2.5" />
                  {request.patientPhone}
                </a>
              )}
              <span className="flex items-center gap-1 tabular-nums">
                <Clock className="w-2.5 h-2.5" />
                {relativeTime(request.createdAt)}
              </span>
              {request.startTime && (
                <span className="flex items-center gap-1 tabular-nums">
                  <Calendar className="w-2.5 h-2.5" />
                  {new Date(request.startTime).toLocaleString([], {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </span>
              )}
              {request.fulfillmentMethod && (
                <span className="inline-flex items-center gap-1 bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wide">
                  {request.fulfillmentMethod === "pickup" ? (
                    <Store className="w-2.5 h-2.5" />
                  ) : (
                    <Truck className="w-2.5 h-2.5" />
                  )}
                  {request.fulfillmentMethod}
                </span>
              )}
              {request.total !== undefined && request.total > 0 && (
                <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700">
                  <DollarSign className="w-2.5 h-2.5" />₦
                  {request.total.toLocaleString()}
                </span>
              )}
            </div>
          </div>
          <ArrowUpRight
            className={cn(
              "w-4 h-4 text-slate-300 shrink-0 transition-transform",
              expanded && "rotate-90 text-emerald-600",
            )}
          />
        </div>

        {isNew && !expanded && (
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center gap-1.5">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onMarkSeen();
              }}
              disabled={loading}
              className="min-h-8 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors inline-flex items-center gap-1 disabled:opacity-50"
            >
              <Eye className="w-3 h-3" />
              Seen
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAccept();
              }}
              disabled={loading}
              className="flex-1 min-h-8 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-1 shadow-sm disabled:opacity-50"
            >
              <CheckCircle className="w-3 h-3" />
              {request.source === "order"
                ? "Approve"
                : request.source === "appointment"
                  ? "Accept"
                  : "Approve"}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onReject();
              }}
              disabled={loading}
              className="min-h-8 px-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors inline-flex items-center gap-1 disabled:opacity-50"
            >
              <XCircle className="w-3 h-3" />
              Decline
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-3.5 md:px-4 pb-3.5 md:pb-4 pt-3 border-t border-slate-100 space-y-2.5">
              {request.notes && (
                <div className="bg-slate-50 rounded-xl p-2.5">
                  <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-1">
                    Patient notes
                  </p>
                  <p className="text-[11px] text-slate-700 leading-relaxed">
                    {request.notes}
                  </p>
                </div>
              )}
              {request.source === "order" &&
                request.items &&
                request.items.length > 0 && (
                  <div className="bg-emerald-50 rounded-xl p-2.5 border border-emerald-100">
                    <p className="text-[9px] font-bold text-emerald-700 uppercase tracking-wide mb-1.5">
                      Order items
                    </p>
                    <div className="space-y-1">
                      {request.items.map((it, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-slate-800 truncate">
                            {it.quantity}× {it.name}
                          </span>
                          <span className="font-bold text-emerald-700 whitespace-nowrap">
                            ₦{(it.price * it.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              {request.deliveryAddress && (
                <div className="flex items-start gap-2 p-2.5 bg-slate-50 rounded-xl">
                  <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[9px] font-bold text-slate-500 uppercase tracking-wide mb-0.5">
                      Delivery address
                    </p>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {request.deliveryAddress}
                    </p>
                  </div>
                </div>
              )}
              {request.source === "appointment" && request.startTime && (
                <div className="flex items-start gap-2 p-2.5 bg-blue-50 rounded-xl border border-blue-100">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[9px] font-bold text-blue-700 uppercase tracking-wide mb-0.5">
                      Scheduled slot
                    </p>
                    <p className="text-[11px] text-blue-900 font-bold tabular-nums">
                      {new Date(request.startTime).toLocaleString([], {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </p>
                  </div>
                </div>
              )}
              {request.responseNotes && (
                <div className="bg-sky-50 rounded-xl p-2.5 border border-sky-100">
                  <p className="text-[9px] font-bold text-sky-700 uppercase tracking-wide mb-1">
                    Center response
                  </p>
                  <p className="text-[11px] text-sky-900 leading-relaxed">
                    {request.responseNotes}
                  </p>
                </div>
              )}
              {isNew && (
                <div className="flex gap-1.5 pt-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onMarkSeen();
                    }}
                    disabled={loading}
                    className="min-h-9 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider text-slate-600 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors inline-flex items-center gap-1"
                  >
                    <Eye className="w-3 h-3" />
                    Seen
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onAccept();
                    }}
                    disabled={loading}
                    className="flex-1 min-h-9 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider text-white bg-emerald-600 hover:bg-emerald-700 transition-colors inline-flex items-center justify-center gap-1 shadow-sm"
                  >
                    <CheckCircle className="w-3 h-3" />
                    {request.source === "order"
                      ? "Approve order"
                      : request.source === "appointment"
                        ? "Accept booking"
                        : "Approve test"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onReject();
                    }}
                    disabled={loading}
                    className="min-h-9 px-3 rounded-lg text-[10px] font-bold uppercase tracking-wider text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3 h-3" />
                    Decline
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function relativeTime(iso: string) {
  if (!iso) return "";
  const t = new Date(iso).getTime();
  const diff = Date.now() - t;
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  const d = Math.floor(diff / 86_400_000);
  if (d < 7) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: "short" });
}
