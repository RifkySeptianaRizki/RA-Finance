import { apiRequest } from "./client";
import { todayISO } from "@/lib/format";
import type { DashboardData } from "@/types/database";

export function fetchDashboard(): Promise<DashboardData> {
  const params = new URLSearchParams({ today: todayISO() });
  return apiRequest<DashboardData>(`/dashboard?${params.toString()}`);
}
