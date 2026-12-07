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

  const empty = { lowStock: 0, critical: 0, criticalItems: [] as any[] };

  try {
    // Reads the same tree as `/inventory` — center's product catalogue
    const snap = await get(ref(db, `doza_centers/${centerId}/products`));
    const all = snap.exists() ? snap.val() : {};
    const products = Object.entries(all).map(([id, v]: any) => ({ id, ...v }));
    const active = products.filter((p: any) => p.isActive !== false);

    const criticalItems = active
      .filter((p: any) => {
        const qty = Number(p.quantity) || 0;
        const reorder = Number(p.reorderLevel) || Number(p.minStockLevel) || 10;
        return qty <= reorder;
      })
      .map((p: any) => ({
        id: p.id,
        name: p.name || "Unnamed",
        quantity: Number(p.quantity) || 0,
        reorderLevel: Number(p.reorderLevel) || Number(p.minStockLevel) || 10,
        category: p.category || "General",
        supplier: p.supplier || null,
      }));

    const payload = {
      lowStock: criticalItems.length,
      critical: criticalItems.filter((i) => i.quantity === 0).length,
      criticalItems,
    };
    return NextResponse.json({ success: true, data: payload, ...payload });
  } catch (err) {
    logger.error({ err, centerId }, "dental/inventory/lowstock GET failed");
    return NextResponse.json({ success: true, data: empty, ...empty });
  }
}
