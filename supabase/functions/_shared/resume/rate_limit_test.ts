/** Rate-limiting unit tests (C40CS-79). */

import { rejects, strictEqual } from "node:assert";
import type { AuthContext } from "../auth.ts";
import { HttpError } from "../http.ts";
import { reserveFeedbackRequest } from "./rate_limit.ts";

function fakeAuth(data: unknown, error: unknown = null): AuthContext {
  return {
    userId: "user-a",
    db: {
      rpc: (name: string) => {
        strictEqual(name, "reserve_resume_feedback_request");
        return Promise.resolve({ data, error });
      },
    },
  } as unknown as AuthContext;
}

Deno.test("rate limiter allows an accepted request", async () => {
  await reserveFeedbackRequest(fakeAuth(true));
});

Deno.test("rate limiter rejects an exceeded limit with 429", async () => {
  await rejects(
    () => reserveFeedbackRequest(fakeAuth(false)),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 429 &&
      error.code === "RATE_LIMIT_EXCEEDED",
  );
});

Deno.test("rate limiter fails closed on database errors", async () => {
  await rejects(
    () => reserveFeedbackRequest(fakeAuth(null, new Error("Database failure"))),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 503 &&
      error.code === "RATE_LIMIT_UNAVAILABLE",
  );
});

Deno.test("rate limiter rejects unexpected database responses", async () => {
  await rejects(
    () => reserveFeedbackRequest(fakeAuth("invalid")),
    (error: unknown) =>
      error instanceof HttpError &&
      error.status === 503 &&
      error.code === "RATE_LIMIT_UNAVAILABLE",
  );
});
