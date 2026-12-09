import { test as base, expect } from "@playwright/test";

// Signed-out browser with the jobs Edge Function stubbed, failing the test on
// any console or page error so no live Supabase project is needed.
export const test = base.extend<{ errors: string[] }>({
  errors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));

      await page.route("**/functions/v1/jobs**", (route) =>
        route.fulfill({
          json: {
            success: true,
            data: [],
            meta: { matching: { status: "signed_out" } },
          },
        }),
      );

      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
