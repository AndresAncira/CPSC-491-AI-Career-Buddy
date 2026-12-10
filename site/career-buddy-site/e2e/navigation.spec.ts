import { expect, test } from "./fixtures";

test("navigates from home to sign in and sign up", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find your next role." }),
  ).toBeVisible();
  await expect(page.getByLabel("Filter by category")).toBeVisible();
  await expect(page.getByText("No roles found in this category.")).toBeVisible();

  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/signin");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();

  await page.getByRole("link", { name: "Sign up" }).click();
  await expect(page).toHaveURL("/signup");
  await expect(
    page.getByRole("heading", { name: "Create account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
});

test("opens the jobs listing directly", async ({ page }) => {
  const response = await page.goto("/jobs");

  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { name: "Browse jobs" })).toBeVisible();
  await expect(page.getByLabel("Filter by category")).toBeVisible();
  await expect(page.getByText("No roles found in this category.")).toBeVisible();
});
