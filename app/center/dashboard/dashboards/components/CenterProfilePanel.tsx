// app/center/dashboard/panels/CenterProfilePanel.tsx
"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import dynamic from "next/dynamic";
import { useDashboard } from "../../DashboardContext";
import { motion, AnimatePresence } from "framer-motion";
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Globe,
  Upload,
  Save,
  Check,
  AlertCircle,
  Loader2,
  Users,
  Eye,
  Pencil,
  Image as ImageIcon,
  Clock,
  Shield,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/app/utils/utils";
import { bebasNeue, poppins } from "@/app/utils/constants";

const CenterMap = dynamic(
  () => import("../components/CenterMap").then((m) => m.CenterMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[320px] bg-slate-100 rounded-2xl animate-pulse" />
    ),
  },
);

type Tab = "profile" | "staff" | "preview";

interface FormShape {
  centerName: string;
  description: string;
  logo: string;
  contactPhone: string;
  contactEmail: string;
  contactWebsite: string;
  address: string;
  lat: number;
  lng: number;
}

function initialFromCenter(center: any): FormShape {
  return {
    centerName: center?.centerName ?? "",
    description: String(
      center?.specificDetails?.description ?? center?.description ?? "",
    ),
    logo: center?.logo ?? "",
    contactPhone: center?.contact?.phone ?? "",
    contactEmail: center?.contact?.email ?? "",
    contactWebsite: center?.contact?.website ?? "",
    address: center?.location?.address ?? "",
    lat: Number(center?.location?.lat) || 0,
    lng: Number(center?.location?.lng) || 0,
  };
}

export default function CenterProfilePanel() {
  const { center, user, setCenter } = useDashboard();
  const [tab, setTab] = useState<Tab>("profile");
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );
  const [error, setError] = useState<string | null>(null);
  const [staff, setStaff] = useState<any[]>([]);
  const [loadingStaff, setLoadingStaff] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<FormShape>(() => initialFromCenter(center));
  const lastCenterIdRef = useRef<string | undefined>(undefined);

  // ── Sync form when the real center loads (id changes from "1" → "DOZA-...")
  useEffect(() => {
    if (!center?.id) return;
    if (center.id === lastCenterIdRef.current) return;
    // Skip the placeholder center (getDefaultCenter() uses id: "1")
    if (center.id === "1" && !center.centerName) return;
    lastCenterIdRef.current = center.id;
    setForm(initialFromCenter(center));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center?.id]);

  // ── Load staff list lazily when Staff tab is opened
  useEffect(() => {
    if (!center?.id || !user?.id || tab !== "staff") return;
    let cancelled = false;
    setLoadingStaff(true);
    fetch(`/api/centers/${center.id}/staff`, {
      headers: { "x-user-id": user.id },
      credentials: "include",
    })
      .then((r) => (r.ok ? r.json() : { success: false }))
      .then((data) => {
        if (!cancelled) setStaff(Array.isArray(data?.data) ? data.data : []);
      })
      .catch(() => {})
      .finally(() => !cancelled && setLoadingStaff(false));
    return () => {
      cancelled = true;
    };
  }, [center?.id, user?.id, tab]);

  // ── Logo picker
  const pickLogo = () => fileInputRef.current?.click();

  const onLogoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo must be under 2 MB.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === "string") {
        setForm((p) => ({ ...p, logo: ev.target!.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  // ── Dirty check
  const baseline = useMemo(() => initialFromCenter(center), [center]);
  const isDirty = useMemo(() => {
    return (
      form.centerName !== baseline.centerName ||
      form.description !== baseline.description ||
      form.logo !== baseline.logo ||
      form.contactPhone !== baseline.contactPhone ||
      form.contactEmail !== baseline.contactEmail ||
      form.contactWebsite !== baseline.contactWebsite ||
      form.address !== baseline.address ||
      Number(form.lat) !== Number(baseline.lat) ||
      Number(form.lng) !== Number(baseline.lng)
    );
  }, [form, baseline]);

  // ── Save
  const handleSave = async () => {
    if (!center?.id || !user?.id) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/centers/${center.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": user.id,
        },
        credentials: "include",
        body: JSON.stringify({
          centerName: form.centerName.trim() || undefined,
          logo: form.logo || undefined,
          description: form.description,
          contact: {
            phone: form.contactPhone.trim(),
            email: form.contactEmail.trim(),
            website: form.contactWebsite.trim(),
          },
          location: {
            address: form.address.trim(),
            lat: Number(form.lat) || 0,
            lng: Number(form.lng) || 0,
          },
          specificDetails: { description: form.description },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success)
        throw new Error(data.error || "Could not save");

      // Update dashboard context — this replaces the shared center so all
      // panels see the fresh values immediately
      setCenter({ ...center, ...data.data });
      // Reset baseline by forcing sync from the fresh center
      lastCenterIdRef.current = data.data.id;
      setForm(initialFromCenter(data.data));
      setSaveStatus("success");
      setTimeout(() => setSaveStatus("idle"), 2200);
    } catch (err: any) {
      setError(err.message || "Network error");
      setSaveStatus("error");
    } finally {
      setSaving(false);
    }
  };

  // ── Reset form to current center state
  const handleReset = () => {
    setForm(initialFromCenter(center));
    setError(null);
    setSaveStatus("idle");
  };

  // ── Loading guard: center data hasn't loaded yet
  const notLoadedYet = !center?.id || (center.id === "1" && !center.centerName);

  if (notLoadedYet) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
        <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
          Loading center…
        </p>
      </div>
    );
  }

  // ── Missing-info tracker
  const missing: string[] = [];
  if (!form.logo) missing.push("Logo");
  if (!form.lat || !form.lng) missing.push("Map pin");
  if (!form.address) missing.push("Address");
  if (!form.contactPhone) missing.push("Phone");
  if (!form.contactEmail) missing.push("Email");
  if (!center.operatingHours?.opening) missing.push("Operating hours");

  return (
    <div className={cn("min-h-screen bg-[#F8FAFC] pb-24", poppins.className)}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-8">
        {/* ═══ Header ═══ */}
        <header className="pt-1 lg:pt-2 mb-5">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1.5">
                <div className="h-4 w-0.5 rounded-full bg-emerald-500 shrink-0" />
                <span className="text-[10px] md:text-[11px] font-bold text-emerald-600 uppercase tracking-[0.15em] truncate">
                  Center
                  {center.centerType
                    ? ` · ${String(center.centerType).replace(/_/g, " ")}`
                    : ""}
                </span>
              </div>
              <h1
                className={cn(
                  "text-2xl sm:text-3xl lg:text-4xl font-bold text-slate-900 tracking-tight leading-tight",
                  poppins.className,
                )}
              >
                {center.centerName || "Your Center"}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                How your center appears on the Doza network
              </p>
            </div>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !isDirty}
              className={cn(
                "shrink-0 inline-flex items-center justify-center gap-1.5 min-h-11 px-4 rounded-xl transition-all active:scale-95",
                isDirty && !saving
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/20"
                  : "bg-white border border-slate-200 text-slate-500",
                saving && "cursor-wait",
              )}
              aria-label="Save profile"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : isDirty ? (
                <Save className="w-3.5 h-3.5" />
              ) : (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span className="text-[10px] font-bold uppercase tracking-wider">
                {saving ? "Saving" : isDirty ? "Save" : "Saved"}
              </span>
            </button>
          </div>

          {missing.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-3 bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900 leading-relaxed">
                <strong>Complete your profile:</strong> missing{" "}
                {missing.join(", ")}. Users cannot find you on the map or
                contact you until these are set.
              </div>
            </motion.div>
          )}

          {/* Tabs */}
          <div className="mt-4 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden pb-1">
            {[
              { id: "profile" as Tab, label: "Edit Profile", icon: Pencil },
              { id: "staff" as Tab, label: "Staff", icon: Users },
              { id: "preview" as Tab, label: "User Preview", icon: Eye },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wide transition-all",
                    active
                      ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Save/error banner */}
        <AnimatePresence>
          {saveStatus !== "idle" && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className={cn(
                "mb-3 px-3.5 py-2.5 rounded-xl border text-xs font-semibold flex items-center gap-2",
                saveStatus === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                  : "bg-rose-50 border-rose-200 text-rose-700",
              )}
            >
              {saveStatus === "success" ? (
                <Check className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span className="truncate">
                {saveStatus === "success"
                  ? "Saved successfully"
                  : error || "Save failed"}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══ PROFILE TAB ═══ */}
        {tab === "profile" && (
          <div className="space-y-3">
            {/* Logo */}
            <SectionCard icon={ImageIcon} title="Brand">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  {form.logo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={form.logo}
                      alt="Logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-8 h-8 text-slate-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={onLogoFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={pickLogo}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {form.logo ? "Replace" : "Upload logo"}
                  </button>
                  <p className="text-[10px] text-slate-500 mt-1.5 leading-snug">
                    PNG or JPG, max 2 MB. Square works best.
                  </p>
                </div>
              </div>
            </SectionCard>

            {/* Name + description */}
            <SectionCard icon={Building2} title="Identity">
              <Field label="Center Name" required>
                <input
                  value={form.centerName}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, centerName: e.target.value }))
                  }
                  placeholder="e.g., Bunker Hills Medical Center"
                  className={inputClass}
                />
              </Field>
              <Field label="Description">
                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  rows={4}
                  placeholder="What users see when they open your profile — services, specialties, anything that helps them decide."
                  className={cn(inputClass, "resize-none leading-relaxed")}
                />
              </Field>
            </SectionCard>

            {/* Contact */}
            <SectionCard icon={Phone} title="Contact">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Phone">
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, contactPhone: e.target.value }))
                    }
                    placeholder="+234 800 000 0000"
                    className={inputClass}
                  />
                </Field>
                <Field label="Email">
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, contactEmail: e.target.value }))
                    }
                    placeholder="hello@yourcenter.com"
                    className={inputClass}
                  />
                </Field>
              </div>
              <Field label="Website">
                <input
                  type="url"
                  value={form.contactWebsite}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, contactWebsite: e.target.value }))
                  }
                  placeholder="https://yourcenter.com"
                  className={inputClass}
                />
              </Field>
              <p className="text-[10px] text-slate-500 leading-snug">
                Users tap the phone to call you or the email to open their mail
                app. Leave any field blank to hide it.
              </p>
            </SectionCard>

            {/* Location */}
            <SectionCard icon={MapPin} title="Location">
              <p className="text-[11px] text-slate-500 -mt-1 mb-2">
                Tap the map to drop a pin, or tap{" "}
                <strong className="text-emerald-700">Use my location</strong> to
                auto-fill.
              </p>
              <div className="rounded-2xl overflow-hidden border border-slate-200">
                <CenterMap
                  center={
                    form.lat && form.lng
                      ? { lat: Number(form.lat), lng: Number(form.lng) }
                      : null
                  }
                  height={280}
                  showUserLocation
                  editable
                  onLocationPick={(lat, lng) =>
                    setForm((p) => ({ ...p, lat, lng }))
                  }
                  onUserLocation={(lat, lng) => {
                    if (!form.lat || !form.lng)
                      setForm((p) => ({ ...p, lat, lng }));
                  }}
                />
              </div>
              <Field label="Address" className="mt-3">
                <input
                  value={form.address}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, address: e.target.value }))
                  }
                  placeholder="Street, City, State"
                  className={inputClass}
                />
              </Field>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Latitude">
                  <input
                    type="number"
                    step="any"
                    value={form.lat || ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        lat: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="0.0000"
                    className={cn(inputClass, "tabular-nums")}
                  />
                </Field>
                <Field label="Longitude">
                  <input
                    type="number"
                    step="any"
                    value={form.lng || ""}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        lng: parseFloat(e.target.value) || 0,
                      }))
                    }
                    placeholder="0.0000"
                    className={cn(inputClass, "tabular-nums")}
                  />
                </Field>
              </div>
            </SectionCard>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              {isDirty && (
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving}
                  className="min-h-12 sm:w-auto px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-slate-50 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <RotateCcw className="w-4 h-4" />
                  Discard
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || !isDirty}
                className={cn(
                  "flex-1 min-h-12 rounded-xl text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99]",
                  isDirty && !saving
                    ? "bg-emerald-600 hover:bg-emerald-700 shadow-lg shadow-emerald-600/20"
                    : "bg-slate-300 cursor-not-allowed",
                )}
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {saving ? "Saving…" : isDirty ? "Save profile" : "All saved"}
              </button>
            </div>
          </div>
        )}

        {/* ═══ STAFF TAB ═══ */}
        {tab === "staff" && (
          <div className="space-y-2">
            {loadingStaff ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-slate-200 rounded-2xl p-4 animate-pulse"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-200 rounded-xl" />
                      <div className="flex-1 space-y-2">
                        <div className="h-3 w-2/3 bg-slate-200 rounded" />
                        <div className="h-2 w-1/3 bg-slate-100 rounded" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : staff.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-5 h-5 text-emerald-600" />
                </div>
                <p className="text-sm font-bold text-slate-900">No staff yet</p>
                <p className="text-xs text-slate-500 mt-1">
                  Add staff members from the Staff Management panel.
                </p>
              </div>
            ) : (
              staff.map((s) => (
                <div
                  key={s.id}
                  className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3 hover:border-emerald-200 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center font-black text-emerald-700 shrink-0">
                    {(s.personalInfo?.fullName || s.name || "S")
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {s.personalInfo?.fullName || s.name || "Staff"}
                    </p>
                    <p className="text-[11px] text-slate-500 capitalize truncate">
                      {s.professional?.role || s.role || "Staff"}
                      {s.professional?.department
                        ? ` · ${s.professional.department}`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shrink-0",
                      s.status === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600",
                    )}
                  >
                    {s.status || "active"}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {/* ═══ PREVIEW TAB ═══ */}
        {tab === "preview" && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
            <div className="relative h-36 bg-gradient-to-br from-emerald-500 to-teal-600">
              {form.logo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={form.logo}
                  alt="Logo"
                  className="absolute bottom-3 left-4 w-16 h-16 rounded-2xl bg-white object-cover border-4 border-white shadow-lg"
                />
              )}
            </div>
            <div className={cn("p-4", form.logo ? "pt-10" : "")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900">
                    {form.centerName || "Center name"}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 capitalize">
                    {String(center.centerType || "").replace(/_/g, " ")}
                  </p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 shrink-0">
                  Center
                </span>
              </div>

              {form.description && (
                <p className="text-sm text-slate-700 mt-3 leading-relaxed">
                  {form.description}
                </p>
              )}

              <div className="mt-4 space-y-2 text-xs text-slate-600">
                {form.address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{form.address}</span>
                  </div>
                )}
                {form.contactPhone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="tabular-nums">{form.contactPhone}</span>
                  </div>
                )}
                {form.contactEmail && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{form.contactEmail}</span>
                  </div>
                )}
                {form.contactWebsite && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">{form.contactWebsite}</span>
                  </div>
                )}
                {center.operatingHours?.opening && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {center.operatingHours.opening} –{" "}
                      {center.operatingHours.closing}
                    </span>
                  </div>
                )}
              </div>

              {form.lat && form.lng && (
                <div className="mt-4 rounded-xl overflow-hidden border border-slate-200">
                  <CenterMap
                    center={{ lat: Number(form.lat), lng: Number(form.lng) }}
                    height={200}
                    showUserLocation={false}
                  />
                </div>
              )}

              <div className="mt-3 flex items-center gap-1.5 text-[10px] text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1.5 rounded-lg">
                <Shield className="w-3 h-3" />
                This is what Doza users see when searching your area
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Reusable input styling ─────────────────────────────
const inputClass =
  "w-full px-3.5 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

// ─── Section card wrapper ─────────────────────────────
function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: any;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
          <Icon className="w-3.5 h-3.5 text-emerald-600" />
        </div>
        <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.15em]">
          {title}
        </h3>
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

// ─── Field wrapper ────────────────────────────────────
function Field({
  label,
  required,
  className,
  children,
}: {
  label: string;
  required?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className="block text-[10px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
