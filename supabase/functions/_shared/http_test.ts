import { strictEqual } from "node:assert";
import { fail, HttpError, ok, preflight } from "./http.ts";
import { handleJobsRequest } from "../jobs/handler.ts";
import { handleProfileRequest } from "../profile/handler.ts";
import { handleProjectsRequest } from "../projects/handler.ts";
import { handleResumeRequest } from "../resume/handler.ts";

const ALLOWED = "https://app.example.com";
const EVIL = "https://evil.example.com";

function req(origin?: string, method = "GET", path = "/"): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: origin ? { Origin: origin } : {},
  });
}

function expectAllowed(res: Response, origin: string) {
  strictEqual(res.headers.get("Access-Control-Allow-Origin"), origin);
  strictEqual(res.headers.get("Vary"), "Origin");
}

function expectNoOrigin(res: Response) {
  strictEqual(res.headers.get("Access-Control-Allow-Origin"), null);
  strictEqual(res.headers.get("Vary"), "Origin");
}

// Each test sets its own allowlist and restores the previous value
function withOrigins(value: string | undefined, fn: () => Promise<void>) {
  return async () => {
    const prev = Deno.env.get("ALLOWED_ORIGINS");
    if (value === undefined) Deno.env.delete("ALLOWED_ORIGINS");
    else Deno.env.set("ALLOWED_ORIGINS", value);
    try {
      await fn();
    } finally {
      if (prev === undefined) Deno.env.delete("ALLOWED_ORIGINS");
      else Deno.env.set("ALLOWED_ORIGINS", prev);
    }
  };
}

const LIST = ` ${ALLOWED}/ , https://other.example.com`;

Deno.test(
  "allowed origin gets exact origin on preflight, ok() and fail()",
  withOrigins(LIST, async () => {
    const pre = preflight(req(ALLOWED, "OPTIONS"));
    strictEqual(pre.status, 200);
    expectAllowed(pre, ALLOWED);
    await pre.body?.cancel();

    const good = ok(req(ALLOWED), { a: 1 });
    expectAllowed(good, ALLOWED);
    await good.body?.cancel();

    const bad = fail(req(ALLOWED), new HttpError(400, "X", "x"));
    strictEqual(bad.status, 400);
    expectAllowed(bad, ALLOWED);
    await bad.body?.cancel();

    const crash = fail(req(ALLOWED), new Error("boom"));
    strictEqual(crash.status, 500);
    expectAllowed(crash, ALLOWED);
    await crash.body?.cancel();
  }),
);

Deno.test(
  "disallowed origin is never echoed and preflight is rejected",
  withOrigins(LIST, async () => {
    const pre = preflight(req(EVIL, "OPTIONS"));
    strictEqual(pre.status, 403);
    expectNoOrigin(pre);
    await pre.body?.cancel();

    for (
      const res of [
        ok(req(EVIL), {}),
        fail(req(EVIL), new HttpError(404, "X", "x")),
      ]
    ) {
      expectNoOrigin(res);
      await res.body?.cancel();
    }
  }),
);

Deno.test(
  "missing Origin still succeeds without CORS origin header",
  withOrigins(LIST, async () => {
    const res = ok(req(), {});
    strictEqual(res.status, 200);
    expectNoOrigin(res);
    await res.body?.cancel();

    const pre = preflight(req(undefined, "OPTIONS"));
    strictEqual(pre.status, 403);
    await pre.body?.cancel();
  }),
);

Deno.test(
  "unset ALLOWED_ORIGINS falls back to local dev origins only",
  withOrigins(undefined, async () => {
    for (const origin of ["http://localhost:3000", "http://127.0.0.1:3000"]) {
      const res = ok(req(origin), {});
      expectAllowed(res, origin);
      await res.body?.cancel();
    }
    const res = ok(req(ALLOWED), {});
    expectNoOrigin(res);
    await res.body?.cancel();
  }),
);

// Regression - every Edge Function routes preflight, /health and errors
// through the allowlist helper
const functions = [
  { name: "jobs", handler: handleJobsRequest, badMethod: "POST" },
  { name: "profile", handler: handleProfileRequest, badMethod: "PUT" },
  { name: "projects", handler: handleProjectsRequest, badMethod: "PUT" },
  { name: "resume", handler: handleResumeRequest, badMethod: "PUT" },
];

for (const { name, handler, badMethod } of functions) {
  Deno.test(
    `${name}: CORS allowlist on preflight, /health and errors`,
    withOrigins(ALLOWED, async () => {
      const base = `/functions/v1/${name}`;

      const pre = await handler(req(ALLOWED, "OPTIONS", base));
      strictEqual(pre.status, 200);
      expectAllowed(pre, ALLOWED);
      await pre.body?.cancel();

      const denied = await handler(req(EVIL, "OPTIONS", base));
      strictEqual(denied.status, 403);
      expectNoOrigin(denied);
      await denied.body?.cancel();

      const health = await handler(req(ALLOWED, "GET", `${base}/health`));
      strictEqual(health.status, 200);
      expectAllowed(health, ALLOWED);
      await health.body?.cancel();

      // Server-to-server smoke check (curl) sends no Origin
      const smoke = await handler(req(undefined, "GET", `${base}/health`));
      strictEqual(smoke.status, 200);
      expectNoOrigin(smoke);
      await smoke.body?.cancel();

      const evilHealth = await handler(req(EVIL, "GET", `${base}/health`));
      strictEqual(evilHealth.status, 200);
      expectNoOrigin(evilHealth);
      await evilHealth.body?.cancel();

      const err = await handler(req(ALLOWED, badMethod, base));
      strictEqual(err.status, 405);
      expectAllowed(err, ALLOWED);
      await err.body?.cancel();
    }),
  );
}
