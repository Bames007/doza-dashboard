// app/center/dashboard/dashboards/hooks/useBedOccupancy.ts
import { useState, useEffect } from "react";
import { apiFetch } from "@/app/lib/api";

const isValidId = (id?: string | null): id is string => {
  return !!id && id !== "undefined" && id !== "null";
};

export interface BedOccupancy {
  total: number;
  occupied: number;
  available: number;
  rate: number;
  history: any[];
}

const EMPTY: BedOccupancy = {
  total: 0,
  occupied: 0,
  available: 0,
  rate: 0,
  history: [],
};

export function useBedOccupancy(centerId?: string, userId?: string) {
  const [occupancy, setOccupancy] = useState<BedOccupancy>(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isValidId(centerId) || !userId) {
      setLoading(false);
      return;
    }

    const fetchOccupancy = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await apiFetch(
          `/api/centers/${centerId}/facilities?type=ward`,
          { userId },
        );

        // Route returns an array of ward facilities:
        // [{ id, name, type, capacity, available, costPerDay, ... }]
        const wards: any[] = Array.isArray(data)
          ? data
          : Array.isArray((data as any)?.data)
            ? (data as any).data
            : [];

        let total = 0;
        let available = 0;
        for (const w of wards) {
          total += Number(w.capacity) || 0;
          available += Number(w.available) || 0;
        }
        const occupied = Math.max(0, total - available);
        const rate = total > 0 ? Math.round((occupied / total) * 100) : 0;

        setOccupancy({ total, occupied, available, rate, history: [] });
      } catch (err: any) {
        setError(err.message || "Failed to load bed occupancy");
        setOccupancy(EMPTY);
      } finally {
        setLoading(false);
      }
    };

    fetchOccupancy();
  }, [centerId, userId]);

  return { occupancy, loading, error };
}
