"use client";

import { motion } from "framer-motion";
import {
  X,
  Download,
  RotateCcw,
  MapPin,
  Phone,
  Mail,
  Calendar,
  User as UserIcon,
  Crown,
  Shield,
  Loader2,
  Building2,
} from "lucide-react";
import { useRef, useState } from "react";
import Image from "next/image";
import jsPDF from "jspdf";
import { Center } from "@/app/center/type";
import { bebasNeue, poppins } from "@/app/utils/constants";
import { cn } from "@/app/utils/utils";
import { toast } from "react-hot-toast";
import { useDozaMedic } from "@/app/hooks/useDozaMedic";

interface StaffMember {
  id: string;
  staffId: string;
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    position: string;
  };
  professional: {
    role: string;
    department: string;
    employmentType: string;
    startDate: string;
  };
  isOwner: boolean;
  status: "active" | "inactive" | "on_leave";
  createdAt: string;
  joinedAt: string;
  lastUpdated: string;
  dozaMedic?: {
    isRegistered: boolean;
    medicId?: string;
    registrationDate?: string;
    registrationStatus?: "pending" | "approved" | "rejected";
    points?: number;
    level?: string;
    lastSynced?: string;
  };
}

interface StaffIDCardModalProps {
  staff: StaffMember;
  onClose: () => void;
  center: Center;
  currentUserId: string;
  onJoinDozaMedic?: (staffId: string, staffEmail: string) => Promise<void>;
}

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

export default function StaffIDCardModal({
  staff,
  onClose,
  center,
  currentUserId,
  onJoinDozaMedic,
}: StaffIDCardModalProps) {
  const idCardRef = useRef<HTMLDivElement>(null);
  const [showBack, setShowBack] = useState(false);
  const { inviteToDozaMedic, loading } = useDozaMedic();

  const hospitalName = center?.centerName || "Healthcare Center";
  const hospitalAddress = center?.location?.address || "Address not available";
  const hospitalPhone = center?.contact?.phone || "N/A";
  const hospitalEmail = center?.contact?.email || "N/A";
  const hospitalType = getCenterTypeDisplay(center?.centerType);

  const getInitials = (name: string): string => {
    if (!name) return "??";
    return name
      .split(" ")
      .map((n) => n.charAt(0))
      .join("")
      .toUpperCase()
      .slice(0, 3);
  };

  const getJoinDate = (): string => {
    if (!staff?.joinedAt) return new Date().toLocaleDateString();
    return new Date(staff.joinedAt).toLocaleDateString();
  };

  const validThrough = new Date();
  validThrough.setFullYear(validThrough.getFullYear() + 1);

  const handleFlip = () => setShowBack(!showBack);

  const downloadPDF = async () => {
    try {
      const pdf = new jsPDF("p", "mm", [89, 140]);

      // Front
      pdf.setFillColor(255, 255, 255);
      pdf.rect(0, 0, 89, 140, "F");
      pdf.setFillColor(5, 150, 105); // solid emerald-600
      pdf.rect(0, 0, 89, 25, "F");
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      pdf.setTextColor(255, 255, 255);
      pdf.text(hospitalName.toUpperCase(), 44.5, 10, { align: "center" });
      pdf.setFontSize(7);
      pdf.text(hospitalType.toUpperCase(), 44.5, 16, { align: "center" });
      pdf.setFontSize(5);
      pdf.text("STAFF IDENTIFICATION", 44.5, 20, { align: "center" });

      const contentStartY = 35;
      pdf.setDrawColor(5, 150, 105);
      pdf.setFillColor(236, 253, 245);
      pdf.circle(44.5, contentStartY + 20, 15, "FD");
      pdf.setFontSize(16);
      pdf.setTextColor(5, 150, 105);
      const initials = getInitials(staff.personalInfo.fullName);
      pdf.text(initials, 44.5, contentStartY + 22, { align: "center" });

      pdf.setFontSize(11);
      pdf.setTextColor(0, 0, 0);
      pdf.setFont("helvetica", "bold");
      const fullName = staff.personalInfo.fullName;
      const nameLines = pdf.splitTextToSize(fullName.toUpperCase(), 80);
      pdf.text(nameLines, 44.5, contentStartY + 50, { align: "center" });

      pdf.setFontSize(8);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(5, 150, 105);
      pdf.text(
        staff.professional.role.toUpperCase(),
        44.5,
        contentStartY + 58,
        {
          align: "center",
        },
      );

      const detailsYStart = contentStartY + 70;
      pdf.setFontSize(6);
      pdf.setTextColor(55, 65, 81);
      pdf.text(`STAFF ID: ${staff.staffId}`, 10, detailsYStart);
      pdf.text(`EMAIL: ${staff.personalInfo.email}`, 10, detailsYStart + 5);
      pdf.text(`PHONE: ${staff.personalInfo.phone}`, 10, detailsYStart + 10);
      pdf.text(`JOINED: ${getJoinDate()}`, 10, detailsYStart + 15);
      pdf.text(
        `DEPT: ${staff.professional.department.toUpperCase()}`,
        10,
        detailsYStart + 20,
      );

      if (staff.dozaMedic?.isRegistered) {
        pdf.text(
          `DOZA MEDIC: ${staff.dozaMedic.level?.toUpperCase() || "MEMBER"}`,
          10,
          detailsYStart + 25,
        );
      } else if (staff.isOwner) {
        pdf.text(`STATUS: OWNER`, 10, detailsYStart + 25);
      }

      pdf.setFontSize(5);
      pdf.setTextColor(107, 114, 128);
      pdf.text(`Issued: ${new Date().toLocaleDateString()}`, 10, 130);
      pdf.text(`Valid Through: ${validThrough.toLocaleDateString()}`, 10, 135);

      pdf.setDrawColor(200, 200, 200);
      pdf.line(50, 125, 85, 125);
      pdf.setFontSize(6);
      pdf.setFont("helvetica", "italic");
      pdf.setTextColor(5, 150, 105);
      pdf.text(staff.personalInfo.fullName, 67.5, 132, { align: "center" });
      pdf.setFontSize(4);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(107, 114, 128);
      pdf.text("Authorized Signature", 67.5, 135, { align: "center" });

      // Back
      pdf.addPage();
      pdf.setFillColor(249, 250, 251);
      pdf.rect(0, 0, 89, 140, "F");
      pdf.setFillColor(5, 150, 105);
      pdf.rect(0, 0, 89, 15, "F");
      pdf.setFontSize(8);
      pdf.setTextColor(255, 255, 255);
      pdf.text("IDENTIFICATION CARD - BACK", 44.5, 8, { align: "center" });

      let currentY = 40;
      const sections = [
        {
          title: "IF FOUND, PLEASE RETURN TO:",
          content: [
            hospitalName,
            hospitalAddress,
            `Phone: ${hospitalPhone}`,
            `Email: ${hospitalEmail}`,
          ],
        },
        {
          title: "EMERGENCY CONTACT",
          content: ["Contact Hospital Security", "Available 24/7"],
        },
      ];
      sections.forEach((section) => {
        pdf.setFillColor(255, 255, 255);
        pdf.setDrawColor(200, 200, 200);
        pdf.roundedRect(10, currentY, 69, 12, 2, 2, "FD");
        pdf.setFontSize(5);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(0, 0, 0);
        pdf.text(section.title, 15, currentY + 3);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(4);
        section.content.forEach((line, idx) => {
          pdf.text(line, 15, currentY + 6 + idx * 2);
        });
        currentY += 15;
      });

      if (staff.dozaMedic?.isRegistered) {
        currentY += 5;
        pdf.setFillColor(236, 253, 245);
        pdf.setDrawColor(167, 243, 208);
        pdf.roundedRect(10, currentY, 69, 10, 2, 2, "FD");
        pdf.setFontSize(5);
        pdf.setFont("helvetica", "bold");
        pdf.setTextColor(6, 95, 70);
        pdf.text("DOZA MEDIC VERIFIED", 15, currentY + 3);
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(4);
        pdf.text(
          `Level: ${staff.dozaMedic.level || "Member"}`,
          15,
          currentY + 6,
        );
        pdf.text(`Points: ${staff.dozaMedic.points || 0}`, 15, currentY + 9);
      }

      pdf.setFillColor(5, 150, 105);
      pdf.rect(0, 125, 89, 15, "F");
      pdf.setFontSize(6);
      pdf.setTextColor(255, 255, 255);
      pdf.text("Powered by Doza Medic", 44.5, 130, { align: "center" });
      pdf.setFontSize(4);
      pdf.text("doza.health", 44.5, 134, { align: "center" });

      pdf.save(
        `${staff.personalInfo.fullName.replace(/\s+/g, "_")}_ID_Card.pdf`,
      );
      toast.success("ID Card downloaded successfully");
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast.error("Failed to download ID card");
    }
  };

  const handleJoinDozaMedic = async () => {
    await inviteToDozaMedic(
      staff.id,
      staff.personalInfo.email,
      center.id,
      center.centerName,
      currentUserId,
    );
  };

  const fullName = staff.personalInfo.fullName;
  const initials = getInitials(staff.personalInfo.fullName);

  return (
    <div
      className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400 hover:text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 md:p-8">
          {/* Modal header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <div className="h-[2px] w-8 bg-emerald-500" />
                <span
                  className={cn(
                    "text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em]",
                    poppins.className,
                  )}
                >
                  Hospital Identification
                </span>
              </div>
              <h2
                className={cn(
                  "text-3xl md:text-4xl text-slate-900",
                  bebasNeue.className,
                )}
              >
                ID <span className="text-emerald-600">CARD</span>
              </h2>
              <p
                className={cn("text-sm text-slate-500 mt-1", poppins.className)}
              >
                Preview and download identification card for {fullName}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleFlip}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 transition-all flex items-center gap-2"
              >
                <RotateCcw size={14} />
                {showBack ? "Front" : "Back"}
              </button>
              <button
                onClick={downloadPDF}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-2 shadow-lg shadow-emerald-200"
              >
                <Download size={14} />
                Download PDF
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            {/* ==================== ID CARD PREVIEW ==================== */}
            <div className="flex-1 flex flex-col items-center">
              <div
                ref={idCardRef}
                className={cn(
                  "relative w-full max-w-[340px] aspect-[5/8] cursor-pointer select-none",
                  poppins.className,
                )}
                style={{ perspective: "1500px" }}
                onClick={handleFlip}
              >
                <motion.div
                  className="relative w-full h-full"
                  initial={false}
                  animate={{ rotateY: showBack ? 180 : 0 }}
                  transition={{
                    duration: 0.7,
                    type: "spring",
                    stiffness: 90,
                    damping: 15,
                  }}
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {/* ========================= FRONT ========================= */}
                  <div
                    className="absolute inset-0 w-full h-full rounded-[24px] overflow-hidden bg-white shadow-[0_20px_50px_-12px_rgba(6,78,59,0.35)] ring-1 ring-slate-900/5"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <div className="flex flex-col h-full">
                      {/* ---------- HEADER (solid emerald, hospital) ---------- */}
                      <div className="bg-emerald-600 px-5 pt-4 pb-16 relative">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {/* Center logo — larger for prominence */}
                            <div className="w-11 h-11 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-sm">
                              {center?.logo ? (
                                <Image
                                  src={center.logo}
                                  alt={hospitalName}
                                  width={36}
                                  height={36}
                                  className="object-contain rounded-md"
                                />
                              ) : (
                                <Building2 className="w-5 h-5 text-emerald-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[7px] font-bold text-emerald-100 uppercase tracking-[0.18em]">
                                Hospital ID
                              </p>
                              <p className="text-[12px] font-bold text-white leading-tight truncate max-w-[140px]">
                                {hospitalName}
                              </p>
                              <span className="inline-block mt-1 text-[6.5px] font-bold uppercase tracking-wider bg-emerald-700 text-white px-1.5 py-0.5 rounded">
                                {hospitalType}
                              </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-[6.5px] font-bold text-emerald-100 uppercase tracking-[0.18em]">
                              Staff ID
                            </p>
                            <p className="text-[10px] font-bold text-white font-mono mt-0.5">
                              {staff.staffId}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* ---------- BODY ---------- */}
                      <div className="flex-1 relative bg-white">
                        {/* Very subtle watermark */}
                        <Shield
                          className="absolute bottom-2 right-2 w-24 h-24 text-emerald-50"
                          strokeWidth={0.6}
                        />

                        {/* Avatar overlapping header */}
                        <div className="absolute -top-12 left-1/2 -translate-x-1/2">
                          <div className="relative">
                            <div className="w-[92px] h-[92px] rounded-full bg-white p-[3px] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)]">
                              <div className="w-full h-full rounded-full bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center">
                                <span className="text-2xl font-bold text-emerald-700 tracking-tight">
                                  {initials}
                                </span>
                              </div>
                            </div>
                            {staff.isOwner && (
                              <div className="absolute -top-0.5 -right-0.5 w-6 h-6 rounded-full bg-amber-400 border-2 border-white flex items-center justify-center shadow">
                                <Crown
                                  className="w-3 h-3 text-white"
                                  fill="currentColor"
                                />
                              </div>
                            )}
                            {staff.dozaMedic?.isRegistered && (
                              <div className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-emerald-600 border-2 border-white flex items-center justify-center shadow">
                                <Shield
                                  className="w-3 h-3 text-white"
                                  fill="currentColor"
                                />
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="pt-14 px-5">
                          {/* Name + role */}
                          <div className="text-center">
                            <h3
                              className={cn(
                                "text-[20px] text-slate-900 leading-none tracking-tight",
                                bebasNeue.className,
                              )}
                            >
                              {fullName.toUpperCase()}
                            </h3>
                            <p className="text-emerald-700 font-bold text-[9px] uppercase tracking-[0.2em] mt-1.5">
                              {staff.professional.role}
                              {staff.isOwner && " · Owner"}
                            </p>
                          </div>

                          {/* Divider */}
                          <div className="flex items-center gap-2 mt-3">
                            <div className="h-px flex-1 bg-slate-200" />
                            <div className="w-1 h-1 rounded-full bg-emerald-600" />
                            <div className="h-px flex-1 bg-slate-200" />
                          </div>

                          {/* Info grid */}
                          <div className="grid grid-cols-2 gap-x-4 gap-y-3 mt-4">
                            {[
                              {
                                label: "Department",
                                value: staff.professional.department,
                              },
                              { label: "Joined", value: getJoinDate() },
                              {
                                label: "Phone",
                                value: staff.personalInfo.phone,
                              },
                              {
                                label: "Email",
                                value: staff.personalInfo.email,
                                truncate: true,
                              },
                            ].map((item) => (
                              <div key={item.label} className="min-w-0">
                                <p className="text-[6.5px] font-bold text-slate-400 uppercase tracking-[0.15em]">
                                  {item.label}
                                </p>
                                <p
                                  className={cn(
                                    "text-[10px] font-semibold text-slate-800 mt-0.5",
                                    item.truncate && "truncate",
                                  )}
                                >
                                  {item.value}
                                </p>
                              </div>
                            ))}
                          </div>

                          {/* Signature */}
                          <div className="mt-4">
                            <div className="h-px w-full bg-slate-200" />
                            <div className="flex justify-between items-baseline mt-1">
                              <p className="text-[5.5px] font-bold text-slate-400 uppercase tracking-[0.18em]">
                                Authorized Signature
                              </p>
                              <p className="text-[9px] italic font-semibold text-emerald-700 truncate max-w-[110px]">
                                {fullName}
                              </p>
                            </div>
                          </div>

                          {/* Micro text */}
                          <p className="text-[5px] text-slate-300 mt-2 font-mono uppercase tracking-[0.25em] text-center">
                            {staff.staffId} · {center.id?.slice(0, 8)} · SECURE
                            ID
                          </p>
                        </div>
                      </div>

                      {/* ---------- FOOTER: validity + QR + status ---------- */}
                      <div className="bg-slate-50 border-t border-slate-200 px-4 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[6px] text-slate-400 uppercase tracking-widest font-semibold">
                              Valid Through
                            </p>
                            <p className="text-[9.5px] font-bold text-slate-700 mt-0.5">
                              {validThrough.toLocaleDateString()}
                            </p>
                          </div>

                          {/* QR (decorative) */}
                          <div className="w-10 h-10 bg-white rounded-md p-1 border border-slate-200 shrink-0">
                            <svg viewBox="0 0 21 21" className="w-full h-full">
                              <rect width="21" height="21" fill="white" />
                              <g fill="#0f172a">
                                <rect x="0" y="0" width="7" height="7" />
                                <rect x="14" y="0" width="7" height="7" />
                                <rect x="0" y="14" width="7" height="7" />
                              </g>
                              <g fill="white">
                                <rect x="1" y="1" width="5" height="5" />
                                <rect x="15" y="1" width="5" height="5" />
                                <rect x="1" y="15" width="5" height="5" />
                              </g>
                              <g fill="#0f172a">
                                <rect x="2" y="2" width="3" height="3" />
                                <rect x="16" y="2" width="3" height="3" />
                                <rect x="2" y="16" width="3" height="3" />
                                <rect x="9" y="0" width="1" height="1" />
                                <rect x="11" y="1" width="1" height="1" />
                                <rect x="9" y="2" width="1" height="1" />
                                <rect x="10" y="3" width="1" height="1" />
                                <rect x="12" y="2" width="1" height="1" />
                                <rect x="9" y="4" width="1" height="1" />
                                <rect x="11" y="4" width="1" height="1" />
                                <rect x="0" y="9" width="1" height="1" />
                                <rect x="2" y="9" width="1" height="1" />
                                <rect x="1" y="10" width="1" height="1" />
                                <rect x="3" y="10" width="1" height="1" />
                                <rect x="0" y="11" width="1" height="1" />
                                <rect x="2" y="11" width="1" height="1" />
                                <rect x="9" y="9" width="1" height="1" />
                                <rect x="11" y="9" width="1" height="1" />
                                <rect x="10" y="10" width="1" height="1" />
                                <rect x="12" y="10" width="1" height="1" />
                                <rect x="9" y="11" width="1" height="1" />
                                <rect x="11" y="11" width="1" height="1" />
                                <rect x="14" y="9" width="1" height="1" />
                                <rect x="16" y="9" width="1" height="1" />
                                <rect x="18" y="9" width="1" height="1" />
                                <rect x="20" y="9" width="1" height="1" />
                                <rect x="15" y="10" width="1" height="1" />
                                <rect x="17" y="10" width="1" height="1" />
                                <rect x="19" y="10" width="1" height="1" />
                                <rect x="9" y="14" width="1" height="1" />
                                <rect x="11" y="14" width="1" height="1" />
                                <rect x="10" y="15" width="1" height="1" />
                                <rect x="12" y="15" width="1" height="1" />
                                <rect x="9" y="16" width="1" height="1" />
                                <rect x="11" y="16" width="1" height="1" />
                                <rect x="14" y="14" width="1" height="1" />
                                <rect x="16" y="14" width="1" height="1" />
                                <rect x="18" y="14" width="1" height="1" />
                                <rect x="20" y="14" width="1" height="1" />
                                <rect x="15" y="15" width="1" height="1" />
                                <rect x="17" y="15" width="1" height="1" />
                                <rect x="19" y="15" width="1" height="1" />
                                <rect x="14" y="16" width="1" height="1" />
                                <rect x="16" y="16" width="1" height="1" />
                                <rect x="18" y="16" width="1" height="1" />
                                <rect x="20" y="16" width="1" height="1" />
                              </g>
                            </svg>
                          </div>

                          <div className="text-right">
                            <p className="text-[6px] text-slate-400 uppercase tracking-widest font-semibold">
                              Status
                            </p>
                            <div className="flex items-center gap-1 justify-end mt-0.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              <p className="text-[9px] font-bold text-emerald-600 uppercase">
                                {staff.status === "active"
                                  ? "Active"
                                  : staff.status === "on_leave"
                                    ? "On Leave"
                                    : "Inactive"}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* ---------- BOTTOM STRIP: Powered by Doza ---------- */}
                      <div className="bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Image
                            src="/logo.png"
                            alt="Doza"
                            width={13}
                            height={13}
                          />
                          <span className="text-[7px] font-bold text-emerald-700 uppercase tracking-wider">
                            Powered by Doza
                          </span>
                        </div>
                        <span className="text-[6px] font-semibold text-slate-400">
                          Doza Medic · doza.health
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ========================= BACK ========================= */}
                  <div
                    className="absolute inset-0 w-full h-full rounded-[24px] overflow-hidden bg-white shadow-[0_20px_50px_-12px_rgba(6,78,59,0.35)] ring-1 ring-slate-900/5"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <div className="flex flex-col h-full">
                      {/* Header (still hospital-first) */}
                      <div className="bg-emerald-600 px-5 pt-4 pb-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center shrink-0">
                              {center?.logo ? (
                                <Image
                                  src={center.logo}
                                  alt=""
                                  width={20}
                                  height={20}
                                  className="object-contain rounded"
                                />
                              ) : (
                                <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[9px] font-bold text-white leading-tight truncate max-w-[150px]">
                                {hospitalName}
                              </p>
                              <p className="text-[6.5px] font-bold text-emerald-100 uppercase tracking-wider">
                                ID Card · Back
                              </p>
                            </div>
                          </div>
                          <Shield className="w-4 h-4 text-emerald-200 shrink-0" />
                        </div>
                      </div>

                      {/* Body */}
                      <div className="flex-1 p-4 space-y-3 bg-slate-50">
                        {/* Magnetic stripe */}
                        <div className="h-7 rounded-md bg-slate-900 shadow-inner" />

                        {/* Return to (with hospital logo) */}
                        <div className="bg-white rounded-xl p-3 border border-slate-200">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <MapPin className="w-3 h-3 text-emerald-600" />
                            <p className="text-[6.5px] font-bold text-slate-500 uppercase tracking-[0.15em]">
                              If Found, Return To
                            </p>
                          </div>
                          <div className="flex items-start gap-2">
                            <div className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                              {center?.logo ? (
                                <Image
                                  src={center.logo}
                                  alt=""
                                  width={22}
                                  height={22}
                                  className="object-contain rounded"
                                />
                              ) : (
                                <Building2 className="w-4 h-4 text-emerald-600" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-[10px] font-bold text-slate-900">
                                {hospitalName}
                              </p>
                              <p className="text-[8px] text-slate-600 leading-relaxed mt-0.5">
                                {hospitalAddress}
                              </p>
                              <div className="flex items-center gap-2 mt-1 flex-wrap">
                                <p className="text-[8px] text-slate-600 flex items-center gap-1">
                                  <Phone className="w-2.5 h-2.5" />{" "}
                                  {hospitalPhone}
                                </p>
                                <p className="text-[8px] text-slate-600 flex items-center gap-1 min-w-0">
                                  <Mail className="w-2.5 h-2.5 shrink-0" />
                                  <span className="truncate">
                                    {hospitalEmail}
                                  </span>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Emergency */}
                        <div className="bg-red-50 rounded-xl p-3 border border-red-200">
                          <p className="text-[6.5px] font-bold text-red-700 uppercase tracking-[0.15em] mb-1">
                            Emergency Contact
                          </p>
                          <p className="text-[9px] font-semibold text-slate-800">
                            {hospitalName} Security · 24/7
                          </p>
                        </div>

                        {/* Doza Medic (if registered) */}
                        {staff.dozaMedic?.isRegistered && (
                          <div className="bg-emerald-600 rounded-xl p-3">
                            <div className="flex items-center gap-1.5 mb-1">
                              <Shield
                                className="w-3 h-3 text-white"
                                fill="currentColor"
                              />
                              <p className="text-[6.5px] font-bold text-white uppercase tracking-[0.15em]">
                                Doza Medic Verified
                              </p>
                            </div>
                            <div className="flex items-end justify-between mt-1.5">
                              <div>
                                <p className="text-[6px] text-emerald-100 uppercase tracking-wider">
                                  Level
                                </p>
                                <p className="text-[11px] font-bold text-white">
                                  {staff.dozaMedic.level || "Member"}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-[6px] text-emerald-100 uppercase tracking-wider">
                                  Points
                                </p>
                                <p className="text-[11px] font-bold text-white">
                                  {staff.dozaMedic.points?.toLocaleString() ||
                                    0}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Bottom strip: Powered by Doza */}
                      <div className="bg-white border-t border-slate-200 px-4 py-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Image
                            src="/logo.png"
                            alt="Doza"
                            width={13}
                            height={13}
                          />
                          <span className="text-[7px] font-bold text-emerald-700 uppercase tracking-wider">
                            Powered by Doza
                          </span>
                        </div>
                        <span className="text-[6px] font-semibold text-slate-400">
                          Doza Medic · doza.health
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>

              <div className="flex items-center gap-2 mt-4 text-slate-400">
                <RotateCcw size={11} />
                <p className={cn("text-[11px] font-medium", poppins.className)}>
                  Click the card to flip
                </p>
              </div>
            </div>

            {/* Sidebar – summary + Doza Medic invite (unchanged) */}
            <div className="lg:w-80 flex-shrink-0 space-y-4">
              <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/60">
                <h4
                  className={cn(
                    "text-sm font-bold text-slate-800 mb-4",
                    bebasNeue.className,
                  )}
                >
                  Staff Information
                </h4>
                <div className="space-y-3 text-sm">
                  {[
                    { label: "Full Name", value: fullName },
                    {
                      label: "Position",
                      value:
                        staff.professional.role +
                        (staff.isOwner ? " (Owner)" : ""),
                    },
                    { label: "Staff ID", value: staff.staffId, mono: true },
                    {
                      label: "Department",
                      value: staff.professional.department,
                    },
                    {
                      label: "Status",
                      value:
                        staff.status === "active"
                          ? "Active"
                          : staff.status === "inactive"
                            ? "Inactive"
                            : "On Leave",
                      emerald: staff.status === "active",
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="flex justify-between items-center border-b border-slate-200/60 pb-2 last:border-0 last:pb-0"
                    >
                      <span className="text-slate-500 text-xs">
                        {item.label}
                      </span>
                      <span
                        className={cn(
                          "text-xs font-semibold text-slate-800",
                          item.mono && "font-mono",
                          item.emerald && "text-emerald-600",
                        )}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {!staff.isOwner && (
                <div className="bg-emerald-50/70 rounded-2xl p-5 border border-emerald-200/60">
                  <h4
                    className={cn(
                      "text-sm font-bold text-emerald-800 mb-3",
                      bebasNeue.className,
                    )}
                  >
                    Doza Medic Status
                  </h4>

                  {staff.dozaMedic?.isRegistered ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-emerald-600" />
                          <span className="text-sm font-medium text-emerald-900">
                            Verified Member
                          </span>
                        </div>
                        <a
                          href={`/medic/profile/${staff.dozaMedic.medicId}`}
                          className="text-emerald-600 text-xs font-bold hover:text-emerald-800 px-3 py-1 bg-white rounded-lg shadow-sm"
                        >
                          View →
                        </a>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="bg-white p-3 rounded-lg border border-emerald-100">
                          <div className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">
                            Level
                          </div>
                          <div className="text-lg font-bold text-emerald-900">
                            {staff.dozaMedic.level || "Member"}
                          </div>
                        </div>
                        <div className="bg-white p-3 rounded-lg border border-emerald-100">
                          <div className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">
                            Points
                          </div>
                          <div className="text-lg font-bold text-emerald-900">
                            {staff.dozaMedic.points?.toLocaleString() || 0}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-sm text-slate-600">
                        Not registered as a Doza Medic.
                      </p>
                      {onJoinDozaMedic && (
                        <button
                          onClick={handleJoinDozaMedic}
                          disabled={loading}
                          className="w-full bg-emerald-600 text-white py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-emerald-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          {loading ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            "Invite to Join"
                          )}
                        </button>
                      )}
                      <p className="text-[10px] text-slate-400">
                        Invite this staff member to join the Doza Medic
                        platform.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
