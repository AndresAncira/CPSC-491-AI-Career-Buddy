import { defineConfig, devices } from "@playwright/test";

const isCI = Boolean(process.env.CI);
// Set to test a deployed site instead of starting Next.js locally.
const deployedURL = process.env.PLAYWRIGHT_BASE_URL;
const port = 3000;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: deployedURL ?? `http://localhost:${port}`,
    trace: isCI ? "on" : "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: deployedURL
    ? undefined
    : {
        // CI builds first, so serve the production build there.
        command: isCI ? "npm run start" : "npm run dev",
        port,
        reuseExistingServer: !isCI,
        timeout: 120_000,
        env: {
          // Placeholders: tests stub Supabase calls, so no live project is needed.
          NEXT_PUBLIC_SUPABASE_URL:
            process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
          NEXT_PUBLIC_SUPABASE_ANON_KEY:
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "e2e-placeholder-anon-key",
        },
      },
});
