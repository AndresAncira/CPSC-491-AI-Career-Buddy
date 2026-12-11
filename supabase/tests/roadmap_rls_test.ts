// C40CS-69: database-level RLS regression for roadmap_progress (SOC 2 CC6.1).
//
// Runs against a local Supabase only. The test creates two synthetic users,
// talks to the Data API with each user's JWT, and deletes both users at the
// end. To run it locally (needs Docker and the Supabase CLI):
//
//   supabase start
//   eval "$(supabase status -o env | grep -E '^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=')"
//   export API_URL ANON_KEY SERVICE_ROLE_KEY
//   deno test --allow-env --allow-net supabase/tests/roadmap_progress_rls_test.ts

function assert(condition: boolean, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEquals<T>(actual: T, expected: T, message: string) {
  if (actual !== expected) {
    throw new Error(
      `${message}\nExpected: ${String(expected)}\nActual: ${String(actual)}`,
    );
  }
}

const API_URL = Deno.env.get("API_URL");
const ANON_KEY = Deno.env.get("ANON_KEY");
const SERVICE_ROLE_KEY = Deno.env.get("SERVICE_ROLE_KEY");

if (!API_URL || !ANON_KEY || !SERVICE_ROLE_KEY) {
  throw new Error(
    "API_URL, ANON_KEY, and SERVICE_ROLE_KEY must be set before running this test.",
  );
}

// Postgres error code PostgREST returns when a row fails an RLS check.
const RLS_VIOLATION = "42501";

const password = "C40CS-69-Test-Password-123!";
const runId = crypto.randomUUID();
const userAEmail = `c40cs44-user-a-${runId}@example.com`;
const userBEmail = `c40cs44-user-b-${runId}@example.com`;

const profilesUrl = `${API_URL}/rest/v1/roadmap_progress`;

async function adminCreateUser(email: string): Promise<string> {
  const response = await fetch(`${API_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      "apikey": SERVICE_ROLE_KEY!,
      "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
    }),
  });

  const body = await response.json();

  assertEquals(response.status, 200, `Failed to create test user ${email}`);
  assert(typeof body.id === "string", `Created user ${email} has no id`);

  return body.id;
}

async function adminDeleteUser(userId: string): Promise<void> {
  await fetch(`${API_URL}/auth/v1/admin/users/${userId}`, {
    method: "DELETE",
    headers: {
      "apikey": SERVICE_ROLE_KEY!,
      "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
    },
  });
}

async function signIn(email: string): Promise<string> {
  const response = await fetch(
    `${API_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "apikey": ANON_KEY!,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
      }),
    },
  );

  const body = await response.json();

  assertEquals(response.status, 200, `Failed to sign in ${email}`);
  assert(
    typeof body.access_token === "string",
    `No access token returned for ${email}`,
  );

  return body.access_token;
}

// Signed-in requests use the user's JWT. Anonymous requests send the anon key
// as the bearer token, which is what a signed-out browser client does.
function headersFor(accessToken: string): HeadersInit {
  return {
    "apikey": ANON_KEY!,
    "Authorization": `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "Prefer": "return=representation",
  };
}

Deno.test("roadmap progress is private and persists", async () => {
  const a = await adminCreateUser(userAEmail);
  let b: string | undefined;
  try {
    b = await adminCreateUser(userBEmail);
    const ta = await signIn(userAEmail), tb = await signIn(userBEmail);
    const row = {
      user_id: a,
      target_career: "engineer",
      skill_key: "sql",
      status: "done",
    };
    const insert = await fetch(profilesUrl, {
      method: "POST",
      headers: headersFor(ta),
      body: JSON.stringify(row),
    });
    assert(insert.ok, "Owner can insert");
    const read = async (token: string) =>
      await (await fetch(`${profilesUrl}?user_id=eq.${a}`, {
        headers: headersFor(token),
      })).json();
    assertEquals(
      (await read(await signIn(userAEmail)))[0].status,
      "done",
      "Persists across login",
    );
    assertEquals((await read(tb)).length, 0, "Other user cannot read");
    const attack = await fetch(profilesUrl, {
      method: "POST",
      headers: headersFor(tb),
      body: JSON.stringify({ ...row, skill_key: "python" }),
    });
    assertEquals(
      (await attack.json()).code,
      RLS_VIOLATION,
      "Other user cannot insert",
    );
    await fetch(`${profilesUrl}?user_id=eq.${a}`, {
      method: "PATCH",
      headers: headersFor(tb),
      body: JSON.stringify({ status: "not_started" }),
    });
    assertEquals(
      (await read(ta))[0].status,
      "done",
      "Other user cannot update",
    );
  } finally {
    await adminDeleteUser(a);
    if (b) await adminDeleteUser(b);
  }
});
