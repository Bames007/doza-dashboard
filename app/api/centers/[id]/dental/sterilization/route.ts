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

  const empty = { total: 0, ready: 0, inProgress: 0, items: [] as any[] };

  try {
    const snap = await get(
      ref(db, `doza_centers/${centerId}/sterilizationItems`),
    );
    const raw = snap.exists() ? Object.entries(snap.val()) : [];

    const items = raw.map(([id, v]: any) => ({
      id,
      name: v.name || v.instrumentName || "Instrument set",
      status: v.status || "ready",
      lastCycle: v.lastCycle || v.updatedAt || new Date().toISOString(),
      cycleNumber: v.cycleNumber || v.batchNumber || null,
    }));

    const total = items.length;
    const ready = items.filter((i: any) => i.status === "ready").length;
    const inProgress = items.filter(
      (i: any) => i.status === "in-progress",
    ).length;

    const payload = { total, ready, inProgress, items };
    return NextResponse.json({ success: true, data: payload, ...payload });
  } catch (err) {
    logger.error({ err, centerId }, "dental/sterilization GET failed");
    return NextResponse.json({ success: true, data: empty, ...empty });
  }
}
