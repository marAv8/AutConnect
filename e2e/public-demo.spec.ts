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

test("both chapter pagers work by keyboard and preserve the public links", async ({ page, browserName }) => {
  await page.goto("/case-studies");
  const top = page.getByRole("navigation", { name: "Case study chapters" });
  const bottom = page.getByRole("navigation", { name: "End of chapter" });
  const title = "A child’s experience is continuous, even when the people supporting them change";
  const checkChapter = async (number: number, heading: string) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await expect(page.getByText("Fictional case", { exact: true })).toBeVisible();
    await expect(page.locator("article figure")).toHaveCount(0);
    await expect(page.locator("article")).not.toContainText(/Chapter \d of \d/);
    for (const nav of [top, bottom]) {
      await expect(nav).toHaveText(`${number} / 4`);
      await expect(nav.getByRole("link", { name: "Previous chapter" })).toHaveCount(number > 1 ? 1 : 0);
      await expect(nav.getByRole("link", { name: "Next chapter" })).toHaveCount(number < 4 ? 1 : 0);
    }
  };
  await checkChapter(1, title);
  await expect(page.getByText(title, { exact: true })).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Meet SuDo" })).toBeVisible();
  await expect(page.getByText(/SuDo is a fictional/)).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).focus();
  // macOS WebKit uses Option-Tab for links with its default keyboard settings.
  const tab = browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
  await page.keyboard.press(tab);
  await expect(top.getByRole("link", { name: "Next chapter" })).toBeFocused();
  await expect(top.getByRole("link")).toHaveCSS("outline-style", "solid");
  await page.keyboard.press(tab);
  await expect(bottom.getByRole("link")).toBeFocused();
  await page.keyboard.press(`Shift+${tab}`);
  await expect(top.getByRole("link")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/chapter=2$/);
  await checkChapter(2, "The space between providers");
  await bottom.getByRole("link", { name: "Next chapter" }).press("Enter");
  await expect(page).toHaveURL(/chapter=3$/);
  await checkChapter(3, "Making observations meaningful");
  await bottom.getByRole("link", { name: "Next chapter" }).press("Enter");
  await expect(page).toHaveURL(/chapter=4$/);
  await checkChapter(4, "Field Observation");
  await expect(page.getByRole("img", { name: /ReVa/ })).toBeVisible();
  const demo = page.locator("article").getByRole("link", { name: "Demo", exact: true });
  await expect(demo).toHaveAttribute("href", "/demo");
  await top.getByRole("link").focus();
  await page.keyboard.press(tab);
  await expect(demo).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/demo$/);
  await page.goBack();
  await checkChapter(4, "Field Observation");
  await bottom.getByRole("link", { name: "Previous chapter" }).press("Enter");
  await checkChapter(3, "Making observations meaningful");
  await top.getByRole("link", { name: "Previous chapter" }).press("Enter");
  await expect(page).toHaveURL(/chapter=2$/);
  await bottom.getByRole("link", { name: "Previous chapter" }).press("Enter");
  await expect(page).toHaveURL(/\/case-studies$/);
  await checkChapter(1, title);
  await page.goBack();
  await checkChapter(2, "The space between providers");
  await top.getByRole("link", { name: "Next chapter" }).click();
  await top.getByRole("link", { name: "Next chapter" }).click();
  await checkChapter(4, "Field Observation");
  await demo.click();
  await expect(page).toHaveURL(/\/demo$/);
});

test("case study chapter pages fit a narrow mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const url of ["/case-studies", "/case-studies?chapter=2", "/case-studies?chapter=3", "/case-studies?chapter=4"]) {
    await page.goto(url);
    await expect(page.locator("h1")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test("page four keeps the supervisor carousel on its opening scene", async ({ page }) => {
  await page.goto("/case-studies?chapter=4");
  const preview = page.getByRole("img", { name: /ReVa/ });
  await expect(preview.locator("img")).toHaveCount(0);
  await expect(preview.locator("[inert]")).toHaveCount(1);
  await expect(preview.getByRole("button")).toHaveCount(0);
  await expect(preview.getByText("Client List")).toBeVisible();
  await expect(preview.getByText("Iris B — BCBA")).toBeVisible();
  await expect(preview.locator(".glass-provider-badge")).toHaveCount(6);
  await expect(preview.locator(".glass-client-badge")).toContainText("ReVa");
  await expect(preview.locator(".dashboard-utility-controls button")).toHaveCount(3);
  await expect(preview.locator(".provider-action-hit-target[data-own-note-menu]")).toBeVisible();

  for (const [width, height] of [[320, 568], [375, 667], [390, 844], [620, 800], [768, 1024], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => preview.evaluate((node) => {
      const frame = node.getBoundingClientRect();
      const badges = [...node.querySelectorAll(".glass-provider-badge, .glass-client-badge")]
        .map((badge) => badge.getBoundingClientRect());
      const dock = node.querySelector(".dashboard-utility-controls")!.getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth &&
        dock.bottom <= frame.bottom + 1 && badges.length === 7 &&
        badges.every((a, i) => a.left >= frame.left && a.right <= frame.right &&
          a.top >= frame.top && a.bottom <= dock.top &&
          badges.slice(i + 1).every((b) =>
            Math.hypot(a.x + a.width / 2 - b.x - b.width / 2,
              a.y + a.height / 2 - b.y - b.height / 2) >= (a.width + b.width) / 2));
    }), { message: `carousel clearance at ${width}×${height}` }).toBe(true);
    await expect(page.locator('article a[href="/demo"]')).toBeInViewport({ ratio: 1 });
  }
  await expect(preview.locator(".provider-action-menu")).toHaveCount(0);
});
