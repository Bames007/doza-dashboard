// app/center/dashboard/DashboardSideBar.tsx
"use client";

import { useDashboard } from "./DashboardContext";
import Image from "next/image";
import { useState, useEffect, useRef } from "react";
import {
  Settings,
  HelpCircle,
  LogOut,
  Bell,
  ChevronRight,
  X,
  MessageCircle,
  Building2,
  Grid,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { getFilteredNavigation } from "../config/navigation";
import type { NavigationItem, UserRole } from "../type";
import { poppins, bebasNeue } from "@/app/utils/constants";
import { cn } from "@/app/utils/utils";

interface NavigationItemWithPanel extends NavigationItem {
  panelId: string;
}

const hrefToPanelMap: Record<string, string> = {
  "/dashboard": "dashboard",
  "/dashboard/facility": "facility-services",
  "/dashboard/doza-requests": "doza-requests",
  "/dashboard/analytics": "analytics",
  "/dashboard/auditlogs": "auditlogs",
  "/dashboard/approvals": "approvals",
  "/dashboard/requisitions": "requisitions",
  "/dashboard/hospital-prescription": "hospital-prescription",
  "/dashboard/hospital-pharmacy-inventory": "hospital-pharmacy-inventory",
  "/dashboard/hospital-pharmacy-drug-store": "hospital-pharmacy-drug-store",
  "/dashboard/hospital-pharmacy-medication-dispensing":
    "hospital-pharmacy-medication-dispensing",
  "/dashboard/sales": "sales",
  "/dashboard/patients": "patients",
  "/dashboard/appointments": "appointments",
  "/dashboard/doctors": "doctors",
  "/dashboard/equipment": "equipment",
  "/dashboard/medical-records": "medical-records",
  "/dashboard/emergency": "emergency",
  "/dashboard/notification": "notification",
  "/dashboard/profile": "center-profile",
  "/dashboard/help": "help",
  "/dashboard/dozaNetwork": "dozaNetwork",
  "/dashboard/drug-verification": "drug-verification",
  "/dashboard/inventory": "inventory",
  "/dashboard/prescriptions": "prescriptions",
  "/dashboard/lab-tests": "lab-tests",
  "/dashboard/staff": "staff",
  "/dashboard/billing": "billing",
  "/dashboard/messages": "messages",
  "/dashboard/settings": "settings",
  "/dashboard/quality-control": "quality-control",
  "/dashboard/results": "results",
  "/dashboard/samples": "samples",
  "/dashboard/subscription": "subscription",
};

const getShortGreeting = (hour: number): string => {
  if (hour < 12) return "Morning";
  if (hour < 18) return "Afternoon";
  return "Evening";
};

const formatRole = (role?: string): string => {
  if (!role) return "Staff";
  return role.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
};

const getCenterTypeDisplay = (type?: string) => {
  if (!type) return "Medical Center";
  const map: Record<string, string> = {
    hospital: "Hospital",
    clinic: "Clinic",
    diagnostic_lab: "Diagnostic Lab",
    pharmacy: "Pharmacy",
    medical_center: "Medical Center",
    dental_clinic: "Dental Clinic",
    optical_center: "Optical Center",
    emergency: "Emergency Center",
    cardiac_center: "Cardiac Center",
  };
  return map[type] || type;
};

interface DashboardSidebarProps {
  onMessagesToggle?: () => void;
}

export default function DashboardSidebar({
  onMessagesToggle,
}: DashboardSidebarProps) {
  const { center, activePanel, user, navigateToPanel, logout } = useDashboard();

  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mainNav, setMainNav] = useState<NavigationItemWithPanel[]>([]);
  const [extraNav, setExtraNav] = useState<NavigationItemWithPanel[]>([]);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [isInactive, setIsInactive] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const inactivityTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Mount guard
  useEffect(() => setMounted(true), []);

  // Live clock (refreshes every 30s — no need for per-second updates)
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  // Responsive breakpoint
  useEffect(() => {
    if (!mounted) return;
    const check = () => setIsMobile(window.innerWidth < 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [mounted]);

  // Build navigation from config
  useEffect(() => {
    if (!user || !center) return;
    const items = getFilteredNavigation(
      user.role as UserRole,
      center.centerType,
    );
    const withPanel = items.map((item) => ({
      ...item,
      panelId: hrefToPanelMap[item.href] || "dashboard",
    }));
    setMainNav(withPanel.slice(0, 3));
    setExtraNav(withPanel.slice(3));
  }, [user, center]);

  // Mobile inactivity dimming
  useEffect(() => {
    if (!mounted || !isMobile) return;
    const reset = () => {
      setIsInactive(false);
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = setTimeout(() => setIsInactive(true), 8000);
    };
    const events = ["mousedown", "touchstart", "scroll", "keydown"];
    events.forEach((e) =>
      document.addEventListener(e, reset, { passive: true }),
    );
    reset();
    return () => {
      events.forEach((e) => document.removeEventListener(e, reset));
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [mounted, isMobile]);

  if (!mounted) return null;

  const userInitial = user?.fullName?.charAt(0)?.toUpperCase() || "U";
  const firstName = user?.fullName?.split(" ")[0] || "User";
  const avatarUrl = user?.avatar || null;
  const displayRole = formatRole(user?.role);
  const greeting = getShortGreeting(now.getHours());
  const timeLabel = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  const handleNav = (panelId: string, pageName: string) => {
    navigateToPanel(panelId, pageName);
    setShowMoreMenu(false);
  };

  const handleMessagesToggle = () => {
    if (onMessagesToggle) onMessagesToggle();
    else handleNav("messages", "Messages");
  };

  const handleLogout = async () => {
    if (typeof logout === "function") {
      logout();
    } else {
      await fetch("/api/auth/logout", { method: "POST" });
      localStorage.clear();
      window.location.href = "/";
    }
  };

  // ═══════════════════════════════════════════════════════════
  //  MOBILE — fixed top header + floating bottom nav
  // ═══════════════════════════════════════════════════════════
  if (isMobile) {
    const primaryMobileItems = mainNav.slice(0, 3);
    const overflowItems = [...mainNav.slice(3), ...extraNav];

    return (
      <div className={poppins.className}>
        {/* ─── Fixed top header ────────────────────────────── */}
        <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200 px-4 h-16 flex items-center justify-between shadow-sm">
          <button
            onClick={() => handleNav("profile", "Profile")}
            className="flex items-center gap-3 text-left min-w-0 flex-1 group"
            aria-label="Open profile"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0 group-active:scale-95 transition-all">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={firstName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-emerald-700 font-bold text-sm">
                  {userInitial}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-slate-900 leading-tight truncate">
                {greeting} {firstName}
              </p>
              <p className="text-[11px] text-slate-500 font-medium leading-snug truncate mt-0.5">
                {displayRole} ·{" "}
                <span className="tabular-nums">{timeLabel}</span>
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleMessagesToggle}
              aria-label="Messages"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center justify-center transition-all relative"
            >
              <MessageCircle className="w-[18px] h-[18px] stroke-[2.2]" />
            </button>
            <button
              onClick={() => handleNav("notification", "Notifications")}
              aria-label="Notifications"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white flex items-center justify-center transition-all relative"
            >
              <Bell className="w-[18px] h-[18px] stroke-[2.2]" />
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-rose-400 rounded-full ring-2 ring-emerald-600" />
            </button>
          </div>
        </header>

        {/* ─── Floating bottom nav ─────────────────────────── */}
        <div
          className={cn(
            "fixed bottom-5 left-4 right-4 z-50 transition-all duration-500",
            isInactive
              ? "opacity-30 translate-y-2 scale-[0.98]"
              : "opacity-100",
          )}
        >
          <div className="bg-emerald-600 backdrop-blur-2xl rounded-[2.2rem] p-2 flex items-center justify-around shadow-2xl shadow-emerald-950/20 border border-emerald-500/40">
            {primaryMobileItems.map((item) => {
              const Icon = item.icon;
              const isActive = activePanel === item.panelId;
              return (
                <button
                  key={item.name}
                  onClick={() => handleNav(item.panelId, item.name)}
                  aria-label={item.name}
                  className={cn(
                    "p-3.5 rounded-2xl transition-all duration-300 relative min-h-11 min-w-11 inline-flex items-center justify-center",
                    isActive
                      ? "bg-white text-emerald-600 shadow-md scale-105"
                      : "text-white/80 hover:text-white",
                  )}
                >
                  <Icon className="w-[18px] h-[18px]" />
                  {isActive && (
                    <motion.span
                      layoutId="activeIndicator"
                      className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-emerald-600 rounded-full"
                    />
                  )}
                </button>
              );
            })}

            {overflowItems.length > 0 && (
              <button
                onClick={() => setShowMoreMenu(true)}
                aria-label="More features"
                className="p-3.5 rounded-2xl text-white/90 bg-emerald-700/60 hover:bg-emerald-700 active:scale-95 transition-all border border-emerald-500/30 min-h-11 min-w-11 inline-flex items-center justify-center"
              >
                <Grid className="w-[18px] h-[18px]" />
              </button>
            )}
          </div>
        </div>

        {/* ─── Fullscreen emerald more-menu sheet ─────────── */}
        <AnimatePresence>
          {showMoreMenu && (
            <motion.div
              initial={{ opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="fixed inset-0 z-[100] bg-emerald-600 backdrop-blur-3xl pt-20 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-emerald-500/40 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-700/60 border border-emerald-500/40 flex items-center justify-center">
                    <Image src="/logo.png" alt="Doza" width={20} height={20} />
                  </div>
                  <div>
                    <h3
                      className={cn(
                        "text-2xl font-bold text-white tracking-wide",
                        bebasNeue.className,
                      )}
                    >
                      MORE
                    </h3>
                    <p className="text-[10px] text-emerald-100/80 uppercase tracking-wider">
                      {center?.centerName || "Center"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowMoreMenu(false)}
                  aria-label="Close menu"
                  className="w-10 h-10 rounded-xl bg-emerald-700/60 hover:bg-emerald-700 text-white flex items-center justify-center transition-all border border-emerald-500/40"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 my-6 flex-1 content-center py-4">
                {overflowItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activePanel === item.panelId;
                  return (
                    <button
                      key={item.name}
                      onClick={() => handleNav(item.panelId, item.name)}
                      className={cn(
                        "w-full flex items-center gap-4 py-4 px-5 rounded-2xl border transition-all group shadow-sm",
                        isActive
                          ? "bg-white border-white text-emerald-600 shadow-lg scale-[1.02]"
                          : "bg-emerald-700/40 border-emerald-500/30 text-white hover:bg-emerald-700/70 hover:border-emerald-400",
                      )}
                    >
                      <div
                        className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110",
                          isActive
                            ? "bg-emerald-600 text-white"
                            : "bg-emerald-800/80 text-white border border-emerald-500/40",
                        )}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0 text-left">
                        <span className="text-base font-semibold">
                          {item.name}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] uppercase font-medium",
                            isActive
                              ? "text-emerald-500"
                              : "text-emerald-200/80",
                          )}
                        >
                          Go to {item.name}
                        </span>
                      </div>
                      <ChevronRight
                        size={18}
                        className={cn(
                          "opacity-60",
                          isActive ? "text-emerald-600" : "text-white",
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-emerald-500/40 flex items-center justify-between gap-3">
                <button
                  onClick={() => handleNav("settings", "Settings")}
                  className="flex-1 py-4 bg-emerald-700/60 hover:bg-emerald-700 text-white border border-emerald-500/40 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition-all min-h-11"
                >
                  <Settings size={18} />
                  <span>Settings</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-4 bg-red-600/80 hover:bg-red-600 text-white border border-red-500/40 rounded-2xl text-xs font-semibold flex items-center justify-center gap-2 transition-all min-h-11"
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // ═══════════════════════════════════════════════════════════
  //  DESKTOP — unchanged sidebar (no top header)
  // ═══════════════════════════════════════════════════════════
  return (
    <div
      className={cn(
        "w-72 h-screen bg-white border-r border-emerald-50 flex flex-col sticky top-0 overflow-hidden",
        poppins.className,
      )}
    >
      {/* Header: logo + user + center */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-200">
            <Image src="/logo.png" alt="Doza" width={22} height={22} />
          </div>
          <span
            className={cn(
              "text-2xl font-black text-emerald-600 tracking-tighter",
              bebasNeue.className,
            )}
          >
            DOZA
          </span>
        </div>

        <button
          onClick={() => handleNav("profile", "Profile")}
          className="w-full bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100 hover:bg-emerald-100/50 transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 shadow-md shadow-emerald-200 flex items-center justify-center text-white font-bold text-lg overflow-hidden shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={firstName}
                  className="w-full h-full object-cover"
                />
              ) : (
                userInitial
              )}
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-sm font-bold text-slate-900 truncate">
                {user?.fullName || "User"}
              </p>
              <p className="text-xs text-emerald-600 font-medium capitalize">
                {displayRole}
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                {user?.email || ""}
              </p>
            </div>
            <ChevronRight className="w-4 h-4 text-emerald-400 group-hover:translate-x-1 transition-transform shrink-0" />
          </div>
        </button>

        <div className="mt-4 px-1">
          <div className="flex items-center gap-3 p-3 bg-gradient-to-r from-emerald-50/80 to-teal-50/80 rounded-xl border border-emerald-100/60">
            <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center border border-emerald-100 shrink-0">
              {center?.logo ? (
                <Image
                  src={center.logo}
                  alt={center.centerName || "Center"}
                  width={32}
                  height={32}
                  className="object-cover rounded-lg"
                />
              ) : (
                <Building2 className="w-5 h-5 text-emerald-500" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-slate-800 truncate">
                {center?.centerName || "Medical Center"}
              </p>
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-100/80 px-2 py-0.5 rounded-full uppercase tracking-wider inline-block mt-0.5">
                {getCenterTypeDisplay(center?.centerType)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 pl-4 pr-3 space-y-1 overflow-y-auto custom-scrollbar">
        <p className="text-[9px] font-black text-emerald-200 uppercase tracking-[0.2em] px-2 mb-3">
          MENU
        </p>
        {[...mainNav, ...extraNav].map((item) => {
          const Icon = item.icon;
          const isActive = activePanel === item.panelId;
          return (
            <button
              key={item.name}
              onClick={() => handleNav(item.panelId, item.name)}
              className={cn(
                "w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl transition-all duration-300 group relative",
                isActive
                  ? "bg-emerald-600 text-white shadow-lg shadow-emerald-200"
                  : "text-slate-500 hover:bg-emerald-50 hover:text-emerald-600",
              )}
            >
              <Icon
                size={18}
                className={
                  isActive
                    ? "text-white"
                    : "text-emerald-500/50 group-hover:text-emerald-600"
                }
              />
              <span className="text-xs font-bold">{item.name}</span>
              {isActive && (
                <motion.div
                  layoutId="activeTab"
                  className="ml-auto w-1 h-4 bg-white/40 rounded-full"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom utility bar */}
      <div className="p-4 mt-auto">
        <div className="bg-emerald-600 rounded-2xl p-1.5 flex items-center justify-between shadow-xl shadow-emerald-900/10 border border-white/10">
          <button
            onClick={() => handleNav("notification", "Notifications")}
            className={cn(
              "p-2.5 rounded-xl transition-all relative group",
              activePanel === "notification"
                ? "bg-white text-emerald-600"
                : "text-emerald-100 hover:text-white hover:bg-white/10",
            )}
            title="Notifications"
          >
            <Bell size={16} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-400 rounded-full border border-emerald-600" />
          </button>

          <button
            onClick={handleMessagesToggle}
            className={cn(
              "p-2.5 rounded-xl transition-all relative group",
              activePanel === "messages"
                ? "bg-white text-emerald-600"
                : "text-emerald-100 hover:text-white hover:bg-white/10",
            )}
            title="Messages"
          >
            <MessageCircle size={16} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-400 rounded-full border border-emerald-600" />
          </button>

          <button
            onClick={() => handleNav("settings", "Settings")}
            className={cn(
              "p-2.5 rounded-xl transition-all relative group",
              activePanel === "settings"
                ? "bg-white text-emerald-600"
                : "text-emerald-100 hover:text-white hover:bg-white/10",
            )}
            title="Settings"
          >
            <Settings size={16} />
          </button>

          <button
            onClick={() => handleNav("help", "Help")}
            className={cn(
              "p-2.5 rounded-xl transition-all relative group",
              activePanel === "help"
                ? "bg-white text-emerald-600"
                : "text-emerald-100 hover:text-white hover:bg-white/10",
            )}
            title="Help"
          >
            <HelpCircle size={16} />
          </button>

          <button
            onClick={handleLogout}
            className="p-2.5 rounded-xl transition-all relative group text-emerald-100 hover:text-white hover:bg-white/10"
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>

        <p className="text-[8px] text-center text-emerald-600 mt-4 font-bold tracking-widest uppercase opacity-40">
          Doza Health © 2026
        </p>
      </div>
    </div>
  );
}
