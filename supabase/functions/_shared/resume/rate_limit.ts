/** AI feedback rate limiting (C40CS-79). */

import type { AuthContext } from "../auth.ts";
import { HttpError } from "../http.ts";

export async function reserveFeedbackRequest(
  auth: AuthContext,
): Promise<void> {
  const { data, error } = await auth.db.rpc(
    "reserve_resume_feedback_request",
  );

  if (error || typeof data !== "boolean") {
    console.error("Resume feedback rate limit check failed.");

    throw new HttpError(
      503,
      "RATE_LIMIT_UNAVAILABLE",
      "AI feedback is temporarily unavailable. Please try again later.",
    );
  }

  if (!data) {
    throw new HttpError(
      429,
      "RATE_LIMIT_EXCEEDED",
      "You have reached the limit of AI feedback requests per 60 seconds. Please try again within 60 seconds.",
    );
  }
}
