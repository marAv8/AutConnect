import { expect, test } from "@playwright/test";

test("login links to the distinct public demo and case study", async ({ page }) => {
  await page.goto("/login");
  const nav = page.getByRole("navigation", { name: "Explore AutConnect" });
  await expect(nav.getByRole("link", { name: "Demo", exact: true })).toHaveAttribute("href", "/demo");
  await expect(nav.getByRole("link", { name: "Case study", exact: true })).toHaveAttribute("href", "/case-studies");
});

test("former case study URL redirects to the demo with playback guidance", async ({ page }) => {
  await page.goto("/case-study");
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByRole("heading", { name: "Explore AutConnect" })).toBeVisible();
  await expect(page.getByText("Select a role to watch its workflow.")).toBeVisible();
  await expect(page.getByText("Pause or explore independently at any time.")).toBeVisible();
  await expect(page.getByRole("region", { name: "Workflows" }).getByRole("button")).toHaveCount(6);
});

test("case study placeholder is linked and returns to the demo", async ({ page }) => {
  await page.goto("/case-studies");
  await expect(page.getByRole("heading", { name: "Case study" })).toBeVisible();
  await expect(page.getByText("In development.")).toBeVisible();
  await page.getByRole("link", { name: "Explore the demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
});
