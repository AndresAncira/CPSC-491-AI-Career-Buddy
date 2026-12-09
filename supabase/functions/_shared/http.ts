/** Shared response helpers for Edge Functions (CONVENTIONS.md envelope). */

export type FieldError = { field: string; message: string };

// CORS - Browser calls from the frontend, limited to ALLOWED_ORIGINS
const DEV_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000";

function allowedOrigins(): string[] {
  return (Deno.env.get("ALLOWED_ORIGINS") ?? DEV_ORIGINS)
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);
}

function isAllowedOrigin(origin: string | null): origin is string {
  return origin !== null && allowedOrigins().includes(origin);
}

// Never echoes an untrusted Origin or "*"; Vary keeps caches per-origin
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin");
  return {
    ...(isAllowedOrigin(origin)
      ? { "Access-Control-Allow-Origin": origin }
      : {}),
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Vary": "Origin",
  };
}

// OPTIONS preflight - 403 unless the Origin is allowlisted
export function preflight(req: Request): Response {
  const allowed = isAllowedOrigin(req.headers.get("Origin"));
  return new Response(allowed ? "ok" : null, {
    status: allowed ? 200 : 403,
    headers: corsHeaders(req),
  });
}

// Typed Error - Status, code, optional field details
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: FieldError[],
  ) {
    super(message);
    this.name = "HttpError";
  }
}

// Success Envelope
export function ok(
  req: Request,
  data: unknown,
  status = 200,
  meta: Record<string, unknown> = {},
): Response {
  return Response.json(
    {
      success: true,
      data,
      meta: { timestamp: new Date().toISOString(), ...meta },
    },
    { status, headers: corsHeaders(req) },
  );
}

// Error Envelope - Unknown errors become a generic 500
export function fail(req: Request, error: unknown): Response {
  if (error instanceof HttpError) {
    return Response.json(
      {
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details?.length ? { details: error.details } : {}),
        },
      },
      { status: error.status, headers: corsHeaders(req) },
    );
  }
  console.error(error);
  return Response.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
      },
    },
    { status: 500, headers: corsHeaders(req) },
  );
}
