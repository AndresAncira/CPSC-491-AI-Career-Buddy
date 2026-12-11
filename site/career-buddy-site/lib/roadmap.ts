import { authHeaders } from "./auth";
export type Status = "not_started" | "in_progress" | "done";
export interface Roadmap { target: string; hasJobData: boolean; noGaps: boolean; completed: number; total: number; milestones: { id: string; title: string; description: string; status: Status; satisfied: boolean; relatedSkills: { name: string; key: string }[] }[] }
export async function getRoadmap(update?: { id: string; status: Status }): Promise<Roadmap | null> {
  const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/roadmap`, { method: update ? "PATCH" : "GET", cache: "no-store", headers: { ...await authHeaders(), apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "", "Content-Type": "application/json" }, body: update ? JSON.stringify(update) : undefined });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new Error(payload.error?.message ?? "Could not load roadmap.");
  return payload.data;
}
