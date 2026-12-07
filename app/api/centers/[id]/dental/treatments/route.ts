import { NextRequest, NextResponse } from "next/server";
import { ref, get } from "firebase/database";
import { db } from "@/app/utils/firebaseConfig";
import logger from "@/app/utils/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;
  const userId = request.headers.get("x-user-id");
  if (!userId)
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 },
    );

  const empty = {
    active: 0,
    completedToday: 0,
    avgDaily: 0,
    list: [] as any[],
  };

  try {
    const snap = await get(
      ref(db, `doza_centers/${centerId}/dentalTreatments`),
    );
    const raw = snap.exists() ? Object.entries(snap.val()) : [];
    const today = new Date().toISOString().split("T")[0];

    const list = raw.map(([id, v]: any) => ({
      id,
      patient: v.patientName || v.patient || "Unknown",
      procedure: v.procedure || v.treatmentName || "Dental procedure",
      tooth: v.tooth || null,
      startTime: v.startTime || v.createdAt,
      status: v.status || "scheduled",
      dentist: v.dentistName || v.dentist || "Unassigned",
    }));

    const completedToday = list.filter(
      (t: any) =>
        t.status === "completed" && String(t.startTime || "").startsWith(today),
    ).length;
    const active = list.filter(
      (t: any) => t.status === "in-progress" || t.status === "scheduled",
    ).length;
    const avgDaily = Math.round((completedToday / 7) * 10) / 10;

    const payload = { active, completedToday, avgDaily, list };
    return NextResponse.json({ success: true, data: payload, ...payload });
  } catch (err) {
    logger.error({ err, centerId }, "dental/treatments GET failed");
    return NextResponse.json({ success: true, data: empty, ...empty });
  }
}
