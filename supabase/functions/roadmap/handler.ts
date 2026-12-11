import { type AuthContext, authenticate } from "../_shared/auth.ts";
import { fail, HttpError, ok, preflight } from "../_shared/http.ts";
import { supabaseCareerProfileStore } from "../_shared/profile/repository.ts";
import { supabaseJobStore } from "../_shared/jobs/repository.ts";
import { supabaseResumeSkillStore } from "../_shared/resume/repository.ts";
import { supabaseProjectStore } from "../_shared/projects/repository.ts";
import { generateRoadmap, type Status } from "./logic.ts";
export interface RoadmapInput {
  target: string;
  required: string[];
  known: string[];
  saved: Record<string, Status>;
}
async function load(auth: AuthContext): Promise<RoadmapInput | null> {
  const { db, userId } = auth;
  const profile = await supabaseCareerProfileStore(db).findByUser(userId);
  if (!profile) return null;
  const [jobs, resume, projects, progress] = await Promise.all([
    supabaseJobStore(db).list(),
    supabaseResumeSkillStore(db).load(userId),
    supabaseProjectStore(db).findByUser(userId),
    db.from("roadmap_progress").select("skill_key,status").eq("user_id", userId)
      .eq("target_career", profile.target_career.trim().toLowerCase()),
  ]);
  if (progress.error) throw progress.error;
  const target = profile.target_career.trim().toLowerCase();
  const exact = jobs.filter((j) => j.title.trim().toLowerCase() === target);
  const relevant = exact.length
    ? exact
    : jobs.filter((j) => j.category.trim().toLowerCase() === target);
  return {
    target,
    required: relevant.flatMap((j) => j.required_skills.map((s) => s.name)),
    known: [
      ...profile.skills,
      ...(resume?.skills.map((s) => s.name) ?? []),
      ...projects.filter((p) => p.status === "completed").flatMap((p) =>
        p.skills_demonstrated
      ),
    ],
    saved: Object.fromEntries(
      (progress.data ?? []).map((p) => [p.skill_key, p.status]),
    ),
  };
}
async function save(
  auth: AuthContext,
  target: string,
  key: string,
  status: Status,
) {
  const { error } = await auth.db.from("roadmap_progress").upsert({
    user_id: auth.userId,
    target_career: target,
    skill_key: key,
    status,
  }, { onConflict: "user_id,target_career,skill_key" });
  if (error) throw error;
}
export function createRoadmapHandler(deps = { authenticate, load, save }) {
  return async (req: Request) => {
    if (req.method === "OPTIONS") return preflight(req);
    try {
      const path = new URL(req.url).pathname.replace(/\/$/, "");
      if (req.method === "GET" && path.endsWith("/roadmap/health")) {
        return ok(req, { status: "ok", service: "roadmap" });
      }
      if (!path.endsWith("/roadmap")) {
        throw new HttpError(404, "RESOURCE_NOT_FOUND", "Unknown route.");
      }
      const auth = await deps.authenticate(req);
      if (!auth) {
        throw new HttpError(
          401,
          "AUTHENTICATION_REQUIRED",
          "Sign in to continue.",
        );
      }
      if (req.method !== "GET" && req.method !== "PATCH") {
        throw new HttpError(405, "INVALID_REQUEST", "Use GET or PATCH.");
      }
      const input = await deps.load(auth);
      if (!input) {
        if (req.method === "PATCH") {
          throw new HttpError(
            404,
            "RESOURCE_NOT_FOUND",
            "Create a profile first.",
          );
        }
        return ok(req, null);
      }
      let roadmap = generateRoadmap(input.required, input.known, input.saved);
      if (req.method === "PATCH") {
        const body = await req.json().catch(() => null);
        if (
          !body ||
          !["not_started", "in_progress", "done"].includes(body.status) ||
          !roadmap.milestones.some((m) => m.id === body.id && !m.satisfied)
        ) {
          throw new HttpError(
            400,
            "VALIDATION_ERROR",
            "Invalid milestone or status.",
          );
        }
        await deps.save(auth, input.target, body.id, body.status);
        roadmap = generateRoadmap(input.required, input.known, {
          ...input.saved,
          [body.id]: body.status,
        });
      }
      return ok(req, {
        ...roadmap,
        target: input.target,
        hasJobData: input.required.length > 0,
      });
    } catch (error) {
      return fail(req, error);
    }
  };
}
