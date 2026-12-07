// app/api/centers/[id]/doza-requests/route.ts

import { NextRequest, NextResponse } from "next/server";
import { ref, get, push, set, update } from "firebase/database";
import { db } from "@/app/utils/firebaseConfig";
import logger from "@/app/utils/logger";
import { rateLimiter } from "@/app/lib/rateLimit";
import { cache } from "@/app/lib/cache";
import {
  unauthorized,
  tooManyRequests,
  handleError,
} from "@/app/lib/apiHelpers";
import { z } from "zod";
import { writeAuditLog, getClientIp } from "@/app/lib/auditLogger";

// ─── Types ─────────────────────────────────────────────────────────────
type Source = "order" | "appointment" | "test";
type NormalizedStatus = "pending" | "scheduled" | "completed" | "cancelled";

interface NormalizedItem {
  id: string;
  source: Source;
  type: "consultation" | "prescription" | "test";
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

// ─── Schemas ───────────────────────────────────────────────────────────
const createSchema = z.object({
  patientName: z.string().min(1),
  patientPhone: z.string().optional(),
  patientEmail: z.string().optional(),
  dozaUserId: z.string().min(1),
  type: z.enum(["consultation", "prescription", "test"]),
  startTime: z.string().datetime().optional(),
  endTime: z.string().datetime().optional(),
  notes: z.string().optional().default(""),
  medication: z.string().optional(),
  dosage: z.string().optional(),
  quantity: z.number().optional(),
  testName: z.string().optional(),
  fulfillmentMethod: z.enum(["pickup", "delivery"]).optional(),
  deliveryAddress: z.string().optional(),
});

const patchSchema = z.object({
  requestId: z.string().min(1),
  action: z.enum(["view", "accept", "reject"]), // ← added "view"
  notes: z.string().optional().default(""),
});

// ─── Status mappers ────────────────────────────────────────────────────
function mapOrderStatus(s: string | undefined): NormalizedStatus {
  const v = (s || "").toLowerCase();
  if (["cancelled", "rejected"].includes(v)) return "cancelled";
  if (["completed", "delivered", "picked_up"].includes(v)) return "completed";
  if (["accepted", "ready"].includes(v)) return "scheduled";
  return "pending";
}
function mapApptStatus(s: string | undefined): NormalizedStatus {
  const v = (s || "").toLowerCase();
  if (["cancelled", "rejected"].includes(v)) return "cancelled";
  if (v === "completed") return "completed";
  if (["confirmed", "scheduled"].includes(v)) return "scheduled";
  return "pending";
}
function mapTestStatus(s: string | undefined): NormalizedStatus {
  const v = (s || "").toLowerCase();
  if (["cancelled", "rejected"].includes(v)) return "cancelled";
  if (v === "completed") return "completed";
  if (v === "approved") return "scheduled";
  return "pending"; // "requested"
}
function mapLegacyStatus(s: string | undefined): NormalizedStatus {
  const v = (s || "").toLowerCase();
  if (v === "cancelled") return "cancelled";
  if (v === "completed") return "completed";
  if (v === "scheduled" || v === "accepted") return "scheduled";
  return "pending";
}

// ─── Normalizers ───────────────────────────────────────────────────────
function normalizeOrder(id: string, o: any): NormalizedItem {
  return {
    id,
    source: "order",
    type: "prescription",
    title: `Order #${o.receiptNumber || id.slice(-6)}`,
    patientName: o.patientName || "Unknown",
    patientPhone: o.patientPhone,
    patientEmail: o.patientEmail,
    dozaUserId: o.dozaUserId || o.userId,
    status: mapOrderStatus(o.status),
    rawStatus: o.status || "pending",
    viewedAt: o.viewedAt || null,
    createdAt: o.createdAt || new Date().toISOString(),
    updatedAt: o.updatedAt,
    notes: o.notes,
    items: o.items || [],
    total: o.total,
    fulfillmentMethod: o.fulfillmentMethod,
    deliveryAddress: o.deliveryAddress,
    medication: o.items?.[0]?.name,
    quantity: o.items?.[0]?.quantity,
    unit: o.items?.[0]?.unit,
    receiptNumber: o.receiptNumber,
  };
}

function normalizeAppointment(id: string, a: any): NormalizedItem {
  return {
    id,
    source: "appointment",
    type: "consultation",
    title: `Appointment · ${a.centerName || "center"}`,
    patientName: a.patientName || "Unknown",
    patientPhone: a.patientPhone,
    patientEmail: a.patientEmail,
    dozaUserId: a.dozaUserId || a.userId,
    status: mapApptStatus(a.status),
    rawStatus: a.status || "confirmed",
    viewedAt: a.viewedAt || null,
    createdAt: a.createdAt || new Date().toISOString(),
    updatedAt: a.updatedAt,
    notes: a.notes,
    startTime: a.startTime,
    endTime: a.endTime,
  };
}

function normalizeTest(id: string, t: any): NormalizedItem {
  return {
    id,
    source: "test",
    type: "test",
    title: `Lab test · ${t.testName || "unspecified"}`,
    patientName: t.patientName || "Unknown",
    patientPhone: t.patientPhone,
    patientEmail: t.patientEmail,
    dozaUserId: t.dozaUserId || t.userId,
    status: mapTestStatus(t.status),
    rawStatus: t.status || "requested",
    viewedAt: t.viewedAt || null,
    createdAt: t.createdAt || new Date().toISOString(),
    updatedAt: t.updatedAt,
    notes: t.notes,
    testName: t.testName,
  };
}

function normalizeLegacy(id: string, r: any): NormalizedItem {
  return {
    id,
    source: "test", // legacy dozaRequests are test-only
    type: (r.type as any) || "test",
    title:
      r.type === "consultation"
        ? "Appointment request"
        : r.type === "prescription"
          ? `Medication · ${r.medication || "unspecified"}`
          : `Lab test · ${r.testName || "unspecified"}`,
    patientName: r.patientName || "Unknown",
    patientPhone: r.patientPhone,
    patientEmail: r.patientEmail,
    dozaUserId: r.dozaUserId,
    status: mapLegacyStatus(r.status),
    rawStatus: r.status || "pending",
    viewedAt: r.viewedAt || null,
    createdAt: r.createdAt || new Date().toISOString(),
    updatedAt: r.updatedAt,
    notes: r.notes,
    startTime: r.startTime,
    endTime: r.endTime,
    medication: r.medication,
    quantity: r.quantity,
    testName: r.testName,
    fulfillmentMethod: r.fulfillmentMethod,
    deliveryAddress: r.deliveryAddress,
    responseNotes: r.responseNotes,
  };
}

// ─── Resolve center name (fix: read centerName, not name) ──────────────
async function resolveCenterName(centerId: string): Promise<string> {
  try {
    const snap = await get(ref(db, `doza_centers/${centerId}`));
    if (!snap.exists()) return "Unknown Center";
    const v = snap.val();
    return v?.centerName || v?.name || "Unknown Center";
  } catch {
    return "Unknown Center";
  }
}

// ─── GET — aggregate all four trees ────────────────────────────────────
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;

  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return unauthorized();

    const userName = request.headers.get("x-user-name") || "Unknown";
    const userRole = request.headers.get("x-user-role") || "staff";

    const rateKey = `${userId}:doza-requests:${centerId}`;
    if (!rateLimiter.check(rateKey, 30, 60)) return tooManyRequests();

    const cacheKey = `doza-requests:${centerId}`;
    // Short TTL — the aggregates need freshness more than throughput.
    const cached = cache.get<{ data: NormalizedItem[]; stats: any }>(cacheKey);
    if (cached) {
      await writeAuditLog({
        centerId,
        userId,
        userName,
        userRole,
        action: "view",
        resource: "dozaRequest",
        resourceId: "list",
        details: `Viewed cached aggregated requests (count: ${cached.data.length})`,
        status: "success",
        ipAddress: getClientIp(request),
        userAgent: request.headers.get("user-agent") || "unknown",
      }).catch((e) => logger.warn(e, "Audit log failed"));
      return NextResponse.json({
        success: true,
        data: cached.data,
        stats: cached.stats,
      });
    }

    const [ordersSnap, apptsSnap, testReqsSnap, legacySnap] = await Promise.all(
      [
        get(ref(db, `doza_centers/${centerId}/orders`)),
        get(ref(db, `doza_centers/${centerId}/appointments`)),
        get(ref(db, `doza_centers/${centerId}/testRequests`)),
        get(ref(db, `doza_centers/${centerId}/dozaRequests`)),
      ],
    );

    const orders: NormalizedItem[] = ordersSnap.exists()
      ? Object.entries(ordersSnap.val()).map(([id, v]) =>
          normalizeOrder(id, v as any),
        )
      : [];

    // The appointments tree can contain both services and tests
    // (from the newer /api/center-appointments flow). Route tests into
    // the `tests` bucket, and services into `appts`.
    const apptsRaw = apptsSnap.exists()
      ? Object.entries(apptsSnap.val()).map(([id, v]) => ({
          id,
          ...(v as any),
        }))
      : [];
    const appts: NormalizedItem[] = apptsRaw
      .filter((a: any) => a.type !== "test")
      .map((a: any) => normalizeAppointment(a.id, a));
    const apptsAsTests: NormalizedItem[] = apptsRaw
      .filter((a: any) => a.type === "test")
      .map((a: any) => normalizeTest(a.id, a));

    const testReqs: NormalizedItem[] = testReqsSnap.exists()
      ? Object.entries(testReqsSnap.val()).map(([id, v]) =>
          normalizeTest(id, v as any),
        )
      : [];

    const legacy: NormalizedItem[] = legacySnap.exists()
      ? Object.entries(legacySnap.val()).map(([id, v]) =>
          normalizeLegacy(id, v as any),
        )
      : [];

    // Deduplicate by id (a record may exist in both appts and testRequests)
    const seen = new Set<string>();
    const combined: NormalizedItem[] = [];
    for (const item of [
      ...orders,
      ...appts,
      ...testReqs,
      ...apptsAsTests,
      ...legacy,
    ]) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }

    // Sort: unviewed pending first, then status bucket, then newest
    const statusWeight: Record<NormalizedStatus, number> = {
      pending: 0,
      scheduled: 1,
      completed: 2,
      cancelled: 3,
    };
    combined.sort((a, b) => {
      const aNew = !a.viewedAt && a.status === "pending";
      const bNew = !b.viewedAt && b.status === "pending";
      if (aNew !== bNew) return aNew ? -1 : 1;
      if (statusWeight[a.status] !== statusWeight[b.status])
        return statusWeight[a.status] - statusWeight[b.status];
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    const stats = combined.reduce(
      (acc, item) => {
        acc.total += 1;
        if (item.status === "pending" && !item.viewedAt) acc.pending += 1;
        else if (item.status === "scheduled") acc.scheduled += 1;
        else if (item.status === "completed") acc.completed += 1;
        else if (item.status === "cancelled") acc.cancelled += 1;
        if (item.source === "order") acc.orders += 1;
        else if (item.source === "appointment") acc.appointments += 1;
        else acc.tests += 1;
        return acc;
      },
      {
        pending: 0,
        scheduled: 0,
        completed: 0,
        cancelled: 0,
        orders: 0,
        appointments: 0,
        tests: 0,
        total: 0,
      },
    );

    cache.set(cacheKey, { data: combined, stats }, 3); // 3-second TTL

    await writeAuditLog({
      centerId,
      userId,
      userName,
      userRole,
      action: "view",
      resource: "dozaRequest",
      resourceId: "list",
      details: `Fetched aggregated requests: orders=${stats.orders}, appts=${stats.appointments}, tests=${stats.tests}, pending=${stats.pending}`,
      status: "success",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "unknown",
    }).catch((e) => logger.warn(e, "Audit log failed"));

    logger.info(
      { centerId, total: stats.total, pending: stats.pending },
      "Aggregated doza requests fetched",
    );

    return NextResponse.json({ success: true, data: combined, stats });
  } catch (error) {
    return handleError(error);
  }
}

// ─── POST — legacy endpoint (unchanged, still supports dozaRequests) ───
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;

  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return unauthorized();

    const userName = request.headers.get("x-user-name") || "Unknown";
    const userRole = request.headers.get("x-user-role") || "staff";

    const rateKey = `${userId}:doza-request-create:${centerId}`;
    if (!rateLimiter.check(rateKey, 10, 60)) return tooManyRequests();

    const body = await request.json();
    const validated = createSchema.parse(body);

    const newRequest = {
      ...validated,
      status: "pending",
      createdBy: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      viewedAt: null,
      responseNotes: "",
      respondedBy: null,
      respondedAt: null,
    };

    const requestsRef = ref(db, `doza_centers/${centerId}/dozaRequests`);
    const newRef = push(requestsRef);
    await set(newRef, newRequest);

    cache.set(`doza-requests:${centerId}`, null, 0);

    // Mirror to user
    if (validated.dozaUserId) {
      const centerName = await resolveCenterName(centerId);
      const userRequestRef = ref(
        db,
        `doza_users/${validated.dozaUserId}/requests/${newRef.key}`,
      );
      await set(userRequestRef, { ...newRequest, centerId, centerName });
    }

    // Notify user (existing tree: doza/users)
    if (validated.dozaUserId) {
      try {
        const notifRef = ref(
          db,
          `doza/users/${validated.dozaUserId}/notifications`,
        );
        const notif = push(notifRef);
        await set(notif, {
          title: "Request Submitted",
          message: `Your ${validated.type} request has been sent to the center.`,
          type: "doza-request",
          link: `/dashboard/doza-requests/${newRef.key}`,
          read: false,
          timestamp: Date.now(),
          centerId,
        });
      } catch (e) {
        logger.warn(e, "Failed to notify user");
      }
    }

    // Notify center owner (existing behavior)
    try {
      const centerSnap = await get(ref(db, `doza_centers/${centerId}`));
      let targetUserId: string | null = null;
      if (centerSnap.exists()) {
        const centerData = centerSnap.val();
        targetUserId =
          centerData.ownerInfo?.userId || centerData.createdBy || null;
      }
      if (targetUserId) {
        const centerNotifRef = ref(
          db,
          `doza_centers/${centerId}/notifications`,
        );
        const notif = push(centerNotifRef);
        await set(notif, {
          userId: targetUserId,
          title: `New ${validated.type} Request`,
          message: `${validated.patientName} requested ${validated.type === "consultation" ? "an appointment" : validated.type === "prescription" ? "medication" : "a test"}.`,
          type: "doza-request",
          status: "pending",
          relatedId: newRef.key,
          timestamp: Date.now(),
          read: false,
          link: "doza-requests",
        });
      }
    } catch (e) {
      logger.warn(e, "Failed to notify center");
    }

    await writeAuditLog({
      centerId,
      userId,
      userName,
      userRole,
      action: "create",
      resource: "dozaRequest",
      resourceId: newRef.key,
      details: `Created ${validated.type} request for "${validated.patientName}"`,
      status: "success",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "unknown",
    }).catch((e) => logger.warn(e, "Audit log failed"));

    return NextResponse.json({
      success: true,
      data: { id: newRef.key, ...newRequest },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0].message },
        { status: 400 },
      );
    }
    return handleError(error);
  }
}

// ─── PATCH — supports view / accept / reject across all trees ──────────
interface ResolvedRequest {
  source: Source;
  centerPath: string;
  userPath: string;
  existing: any;
  userUid: string;
}

async function resolveRequest(
  centerId: string,
  requestId: string,
): Promise<ResolvedRequest | null> {
  const candidates: Array<{
    source: Source;
    path: string;
    userPathTemplate: (uid: string) => string;
  }> = [
    {
      source: "order",
      path: `doza_centers/${centerId}/orders/${requestId}`,
      userPathTemplate: (uid) => `doza_users/${uid}/orders/${requestId}`,
    },
    {
      source: "appointment",
      path: `doza_centers/${centerId}/appointments/${requestId}`,
      userPathTemplate: (uid) =>
        `doza_users/${uid}/centerAppointments/${requestId}`,
    },
    {
      source: "test",
      path: `doza_centers/${centerId}/testRequests/${requestId}`,
      userPathTemplate: (uid) =>
        `doza_users/${uid}/centerAppointments/${requestId}`,
    },
    {
      source: "test",
      path: `doza_centers/${centerId}/dozaRequests/${requestId}`,
      userPathTemplate: (uid) => `doza_users/${uid}/requests/${requestId}`,
    },
  ];

  for (const c of candidates) {
    const snap = await get(ref(db, c.path));
    if (!snap.exists()) continue;
    const existing = snap.val();
    const userUid = existing.dozaUserId || existing.userId || "";
    if (!userUid) return null;
    return {
      source: c.source,
      centerPath: c.path,
      userPath: c.userPathTemplate(userUid),
      existing,
      userUid,
    };
  }
  return null;
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: centerId } = await params;

  try {
    const userId = request.headers.get("x-user-id");
    if (!userId) return unauthorized();

    const userName = request.headers.get("x-user-name") || "Unknown";
    const userRole = request.headers.get("x-user-role") || "staff";

    const rateKey = `${userId}:doza-requests-patch:${centerId}`;
    if (!rateLimiter.check(rateKey, 20, 60)) return tooManyRequests();

    const body = await request.json();
    const { requestId, action, notes } = patchSchema.parse(body);

    const resolved = await resolveRequest(centerId, requestId);
    if (!resolved) {
      return NextResponse.json(
        { success: false, error: "Request not found" },
        { status: 404 },
      );
    }

    const now = new Date().toISOString();
    const patch: Record<string, any> = {
      updatedAt: now,
      viewedAt: resolved.existing.viewedAt || now,
    };

    if (action === "view") {
      // Just record that the center saw it. Status unchanged.
    } else if (action === "accept") {
      // Correct status per source
      if (resolved.source === "order") patch.status = "accepted";
      else if (resolved.source === "appointment") patch.status = "confirmed";
      else patch.status = "approved";
      patch.responseNotes = notes || "";
      patch.respondedBy = userId;
      patch.respondedAt = now;
    } else {
      // reject
      patch.status = "cancelled";
      patch.responseNotes = notes || "";
      patch.respondedBy = userId;
      patch.respondedAt = now;
      patch.cancellationReason = notes || "";
    }

    // 1. Update center tree
    await update(ref(db, resolved.centerPath), patch);

    // 2. Mirror to user tree (best-effort)
    try {
      const userSnap = await get(ref(db, resolved.userPath));
      if (userSnap.exists()) {
        await update(ref(db, resolved.userPath), patch);
      }
    } catch (e) {
      logger.warn(e, "Failed to update user copy");
    }

    // 3. Mirror receipt status on orders
    if (resolved.source === "order" && patch.status) {
      try {
        await update(
          ref(db, `doza_users/${resolved.userUid}/orders/${requestId}/receipt`),
          { status: patch.status },
        );
      } catch {}
    }

    // 4. On reject, dismiss user's scheduled reminders for this request
    if (action === "reject") {
      try {
        const remSnap = await get(
          ref(db, `doza_users/${resolved.userUid}/reminders`),
        );
        if (remSnap.exists()) {
          const rems = remSnap.val();
          for (const [rid, r] of Object.entries(rems) as any) {
            if (r.refId === requestId && r.status === "scheduled") {
              await update(
                ref(db, `doza_users/${resolved.userUid}/reminders/${rid}`),
                { status: "dismissed" },
              );
            }
          }
        }
      } catch {}
    }

    // 5. Notify user (existing tree: doza/users)
    try {
      const notifRef = ref(db, `doza/users/${resolved.userUid}/notifications`);
      const notif = push(notifRef);
      const title =
        action === "accept"
          ? "Request Approved"
          : action === "reject"
            ? "Request Rejected"
            : "Request Seen";
      const message =
        action === "accept"
          ? `Your ${resolved.source} request has been accepted.`
          : action === "reject"
            ? `Your ${resolved.source} request was declined.`
            : `Your ${resolved.source} request was viewed by the center.`;
      await set(notif, {
        title,
        message,
        type: "doza-request",
        link: `/dashboard/doza-requests/${requestId}`,
        read: false,
        timestamp: Date.now(),
        centerId,
        requestId,
      });
    } catch (e) {
      logger.warn(e, "Failed to notify user");
    }

    // 6. Invalidate cache
    cache.set(`doza-requests:${centerId}`, null, 0);

    // 7. Audit log
    await writeAuditLog({
      centerId,
      userId,
      userName,
      userRole,
      action: "update",
      resource: "dozaRequest",
      resourceId: requestId,
      details: `${action} ${resolved.source} request for "${resolved.existing.patientName}"`,
      status: "success",
      ipAddress: getClientIp(request),
      userAgent: request.headers.get("user-agent") || "unknown",
    }).catch((e) => logger.warn(e, "Audit log failed"));

    return NextResponse.json({
      success: true,
      data: { id: requestId, ...patch },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0].message },
        { status: 400 },
      );
    }
    return handleError(error);
  }
}
