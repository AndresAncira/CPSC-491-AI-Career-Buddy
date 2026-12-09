import { expect, test } from "./fixtures";

// These layouts wrap pages in ProtectedRoute, which redirects signed-out users.
for (const path of ["/dashboard", "/profile", "/projects", "/onboarding"]) {
  test(`signed-out ${path} redirects to sign in`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(
      `/signin?callbackUrl=${encodeURIComponent(path)}`,
    );
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
}

// /resume has no ProtectedRoute; it renders its own signed-out guard.
test("signed-out /resume shows the sign-in guard", async ({ page }) => {
  await page.goto("/resume");
  await expect(
    page.getByText("Sign in to upload your resume and see your skills."),
  ).toBeVisible();

  await page.getByRole("main").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/signin");
});
