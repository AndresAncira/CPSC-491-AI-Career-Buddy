import {
  compareSkills,
  normalizeSkills,
  type Skill,
} from "../_shared/skills.ts";
export type Status = "not_started" | "in_progress" | "done";
export function generateRoadmap(
  required: string[],
  known: string[],
  saved: Record<string, Status>,
) {
  const skills = normalizeSkills([...required].sort());
  const { matched } = compareSkills(normalizeSkills(known), skills);
  const satisfied = new Set(matched.map((s) => s.key));
  const milestones = skills.map((skill: Skill) => ({
    id: skill.key,
    title: `Learn ${skill.name}`,
    description: `Develop and demonstrate ${skill.name}.`,
    relatedSkills: [skill],
    satisfied: satisfied.has(skill.key),
    status: satisfied.has(skill.key)
      ? "done" as const
      : (Object.hasOwn(saved, skill.key)
        ? saved[skill.key]
        : "not_started" as const),
  }));
  return {
    milestones,
    completed: milestones.filter((m) => m.status === "done").length,
    total: milestones.length,
    noGaps: matched.length === skills.length,
  };
}
