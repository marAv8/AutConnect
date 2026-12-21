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

test("case study offers three chapters with previous, next, and demo links", async ({ page }) => {
  await page.goto("/case-studies");
  await expect(page.getByRole("heading", { name: "Beyond a single session" })).toBeVisible();
  await expect(page.getByText("Chapter 1 of 3", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "1 The client's day" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Next chapter" }).click();
  await expect(page).toHaveURL(/chapter=2$/);
  await expect(page.getByRole("heading", { name: "The space between providers" })).toBeVisible();
  await page.getByRole("link", { name: "Next chapter" }).click();
  await expect(page).toHaveURL(/chapter=3$/);
  await expect(page.getByRole("heading", { name: "Making observations meaningful" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What still needs to be learned" })).toBeVisible();
  await page.getByRole("link", { name: "Previous chapter" }).click();
  await expect(page).toHaveURL(/chapter=2$/);
  await page.getByRole("navigation", { name: "Case study chapters" }).getByRole("link", { name: /Signals & insights/ }).click();
  await page.getByRole("link", { name: "Explore the demo" }).click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("case study chapter pages fit a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const url of ["/case-studies", "/case-studies?chapter=2", "/case-studies?chapter=3"]) {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
