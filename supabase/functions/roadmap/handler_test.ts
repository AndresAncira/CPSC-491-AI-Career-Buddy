import { strictEqual } from "node:assert";
import type { AuthContext } from "../_shared/auth.ts";
import { createRoadmapHandler, type RoadmapInput } from "./handler.ts";
import type { Status } from "./logic.ts";
Deno.test("roadmap auth, empty, update and reload", async () => {
  let input: RoadmapInput | null = null;
  const handler = createRoadmapHandler({
    authenticate: (req) =>
      Promise.resolve(
        req.headers.has("Authorization")
          ? { userId: "a" } as AuthContext
          : null,
      ),
    load: () => Promise.resolve(input),
    save: (_auth, _target, key, status: Status) => {
      if (input) input.saved[key] = status;
      return Promise.resolve();
    },
  });
  const request = (body?: unknown, signedIn = true) =>
    new Request("http://localhost/roadmap", {
      method: body ? "PATCH" : "GET",
      headers: signedIn ? { Authorization: "Bearer a" } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  strictEqual((await handler(request(undefined, false))).status, 401);
  strictEqual((await (await handler(request())).json()).data, null);
  input = { target: "engineer", required: ["SQL"], known: [], saved: {} };
  strictEqual(
    (await handler(request({ id: "invalid", status: "done" }))).status,
    400,
  );
  strictEqual(
    (await handler(request({ id: "sql", status: "done" }))).status,
    200,
  );
  strictEqual((await (await handler(request())).json()).data.completed, 1);
});
