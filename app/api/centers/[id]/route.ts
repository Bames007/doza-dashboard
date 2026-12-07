// app/api/centers/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { ref, get, update } from "firebase/database";
import { db } from "@/app/utils/firebaseConfig";
import { z } from "zod";
import logger from "@/app/utils/logger";

const patchSchema = z.object({
  centerName: z.string().min(1).optional(),
  logo: z
    .string()
    .optional()
    .refine(
      (v) =>
        !v ||
        v.startsWith("data:image/") ||
        v.startsWith("http://") ||
        v.startsWith("https://"),
      { message: "Logo must be a data URL or http(s) URL" },
    ),
  description: z.string().optional(),
  contact: z
    .object({
      phone: z.string().optional(),
      email: z.string().optional(),
      website: z.string().optional(),
    })
    .partial()
    .optional(),
  location: z
    .object({
      address: z.string(),
      lat: z.number(),
      lng: z.number(),
    })
    .optional(),
  specificDetails: z.record(z.string(), z.any()).optional(),
});

// ─── GET ──────────────────────────────────────────────────────────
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

  try {
    const snap = await get(ref(db, `doza_centers/${centerId}`));
    if (!snap.exists())
      return NextResponse.json(
        { success: false, error: "Center not found" },
        { status: 404 },
      );

    const data = snap.val() || {};
    return NextResponse.json({
      success: true,
      data: { id: centerId, ...data },
    });
  } catch (err: any) {
    logger.error({ err: err?.message, centerId }, "center GET failed");
    return NextResponse.json(
      { success: false, error: "Unable to fetch center" },
      { status: 500 },
    );
  }
}

// ─── PATCH (unchanged, kept for context) ─────────────────────────
export async function PATCH(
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

  try {
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn(
        { centerId, userId, errors: parsed.error.flatten(), received: body },
        "Center PATCH validation failed",
      );
      return NextResponse.json(
        {
          success: false,
          error: "Invalid payload",
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }

    const p = parsed.data;

    const existingSnap = await get(ref(db, `doza_centers/${centerId}`));
    const existing = existingSnap.exists() ? existingSnap.val() : {};

    const patch: Record<string, any> = {
      updatedAt: new Date().toISOString(),
      updatedBy: userId,
    };

    if (p.centerName !== undefined) patch.centerName = p.centerName;
    if (p.logo !== undefined) patch.logo = p.logo;

    if (p.contact !== undefined) {
      const prevContact = existing.contact || {};
      patch.contact = {
        ...prevContact,
        ...Object.fromEntries(
          Object.entries(p.contact).filter(([, v]) => v !== undefined),
        ),
      };
    }

    if (p.location !== undefined) {
      patch.location = { ...(existing.location || {}), ...p.location };
    }

    const incomingDescription =
      p.description ?? (p.specificDetails?.description as string | undefined);

    if (p.specificDetails || incomingDescription !== undefined) {
      patch.specificDetails = {
        ...(existing.specificDetails || {}),
        ...(p.specificDetails || {}),
        ...(incomingDescription !== undefined
          ? { description: incomingDescription }
          : {}),
      };
    }

    await update(ref(db, `doza_centers/${centerId}`), patch);
    const fresh = await get(ref(db, `doza_centers/${centerId}`));

    logger.info(
      { centerId, userId, fields: Object.keys(patch) },
      "Center profile updated",
    );

    return NextResponse.json({
      success: true,
      data: { id: centerId, ...(fresh.val() || {}) },
    });
  } catch (err: any) {
    logger.error({ err: err?.message, centerId }, "center PATCH failed");
    return NextResponse.json(
      { success: false, error: "Unable to update profile" },
      { status: 500 },
    );
  }
}
