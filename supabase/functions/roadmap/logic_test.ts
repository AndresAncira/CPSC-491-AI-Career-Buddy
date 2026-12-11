import { deepStrictEqual, strictEqual } from "node:assert";
import { generateRoadmap } from "./logic.ts";
Deno.test("stable ordering and aliases", () => {
  deepStrictEqual(
    generateRoadmap(["SQL", "JS"], [], {}),
    generateRoadmap(["JS", "SQL"], [], {}),
  );
  strictEqual(generateRoadmap(["JavaScript"], ["js"], {}).completed, 1);
});
Deno.test("saved progress and acquired skill", () => {
  const result = generateRoadmap(["SQL", "Python"], ["SQL"], {
    python: "in_progress",
  });
  strictEqual(result.completed, 1);
  strictEqual(result.milestones[0].status, "in_progress");
  strictEqual(generateRoadmap(["SQL"], ["sql"], {}).noGaps, true);
});
