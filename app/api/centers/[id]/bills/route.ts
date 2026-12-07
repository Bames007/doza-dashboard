// app/api/centers/[id]/bills/route.ts
import { NextRequest, NextResponse } from "next/server";
import { ref, get } from "firebase/database";
import { db } from "@/app/utils/firebaseConfig";
import { rateLimiter } from "@/app/lib/rateLimit";
import { cache } from "@/app/lib/cache";
import {
  unauthorized,
  tooManyRequests,
  handleError,
} from "@/app/lib/apiHelpers";
import logger from "@/app/utils/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return unauthorized();

    const rateKey = `${userId}:center-bills:${centerId}`;
    if (!rateLimiter.check(rateKey, 30, 60)) return tooManyRequests();

    const cacheKey = `center-bills:${centerId}`;
    const cached = cache.get<any[]>(cacheKey);
    if (cached) return NextResponse.json({ success: true, data: cached });

    // Two reads total — patients (for names) + bills (whole tree)
    const [patientsSnap, billsSnap] = await Promise.all([
      get(ref(db, `doza_centers/${centerId}/patients`)),
      get(ref(db, `doza_centers/${centerId}/bills`)),
    ]);

    const patientsData = patientsSnap.exists() ? patientsSnap.val() : {};
    const billsData = billsSnap.exists() ? billsSnap.val() : {};

    const patientNameFor = (pid: string) => {
      const p = patientsData[pid];
      return (
        p?.fullName ||
        p?.name ||
        p?.personalInfo?.fullName ||
        p?.profile?.fullName ||
        "Unknown"
      );
    };

    const allBills: any[] = [];
    for (const [key, val] of Object.entries(billsData)) {
      if (!val || typeof val !== "object") continue;

      // Shape A: flat — { billId: { patientId, amount, ... } }
      if ("patientId" in (val as any) || "amount" in (val as any)) {
        const bill = val as any;
        allBills.push({
          id: key,
          ...bill,
          patientName: bill.patientName || patientNameFor(bill.patientId || ""),
        });
      } else {
        // Shape B: nested — { patientId: { billId: { amount, ... } } }
        for (const [billId, bill] of Object.entries(val as any)) {
          if (!bill || typeof bill !== "object") continue;
          allBills.push({
            id: billId,
            patientId: key,
            patientName: patientNameFor(key),
            ...(bill as any),
          });
        }
      }
    }

    allBills.sort((a, b) => {
      const aT =
        typeof a.createdAt === "number"
          ? a.createdAt
          : new Date(a.createdAt || 0).getTime();
      const bT =
        typeof b.createdAt === "number"
          ? b.createdAt
          : new Date(b.createdAt || 0).getTime();
      return bT - aT;
    });

    cache.set(cacheKey, allBills, 30);
    return NextResponse.json({ success: true, data: allBills });
  } catch (error) {
    logger.error({ error, centerId }, "center-bills GET failed");
    return handleError(error);
  }
}
