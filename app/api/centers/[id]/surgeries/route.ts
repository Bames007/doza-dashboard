// app/api/centers/[id]/surgeries/route.ts
// URL: /api/centers/[id]/surgeries
// Method: GET
// app/api/centers/[id]/surgeries/route.ts
import { NextRequest, NextResponse } from "next/server";
import { ref, get } from "firebase/database";
import { db } from "@/app/utils/firebaseConfig";
import logger from "@/app/utils/logger";
import { rateLimiter } from "@/app/lib/rateLimit";
import { cache } from "@/app/lib/cache";
import {
  unauthorized,
  tooManyRequests,
  handleError,
} from "@/app/lib/apiHelpers";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;
  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return unauthorized();

    const rateKey = `${userId}:surgeries:${centerId}`;
    if (!rateLimiter.check(rateKey, 30, 60)) return tooManyRequests();

    const cacheKey = `surgeries:${centerId}`;
    const cached = cache.get<any>(cacheKey);
    if (cached) {
      return NextResponse.json({ success: true, data: cached, ...cached });
    }

    const snap = await get(ref(db, `doza_centers/${centerId}/surgeries`));
    const raw = snap.exists() ? snap.val() : {};
    const list = Object.entries(raw).map(([id, v]: any) => ({ id, ...v }));

    const today = new Date().toISOString().split("T")[0];
    const todayCount = list.filter((s: any) =>
      String(s.date || s.startTime || s.createdAt || "").startsWith(today),
    ).length;
    const completed = list.filter((s: any) => s.status === "completed").length;
    const ongoing = list.filter((s: any) => s.status === "in-progress").length;
    const scheduled = list.filter((s: any) => s.status === "scheduled").length;

    // Object shape: `HospitalDashboard` reads `.today` / `.completed`
    // Array shape: `DefaultDashboard` does `Array.isArray(data)`
    // → serve both via a top-level spread + a `list` field
    const stats = { today: todayCount, completed, ongoing, scheduled, list };
    cache.set(cacheKey, stats, 30);

    return NextResponse.json({
      success: true,
      data: stats,
      ...stats, // top-level access: data.today, data.completed
      list, // top-level array for clients doing Array.isArray()
      surgeries: list, // alias
    });
  } catch (error) {
    return handleError(error);
  }
}
