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
  const image = page.getByRole("link", { name: "View full Field Observation screenshot" });
  const demo = page.locator("article").getByRole("link", { name: "Demo", exact: true });
  await expect(demo).toHaveAttribute("href", "/demo");
  await top.getByRole("link").focus();
  await page.keyboard.press(tab);
  await expect(image).toBeFocused();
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

test("the complete ReVa carousel fits the page and opens the same original image", async ({ page }) => {
  await page.goto("/case-studies?chapter=4");
  const image = page.getByRole("img", { name: /ReVa/ });
  await image.evaluate((node: HTMLImageElement) => node.decode());
  for (const [width, height] of [[320, 568], [390, 844], [620, 800], [768, 1024], [1280, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    const size = await image.evaluate((node: HTMLImageElement) => {
      const bounds = node.getBoundingClientRect();
      const frame = node.parentElement!.getBoundingClientRect();
      return {
        original: [node.naturalWidth, node.naturalHeight],
        ratio: bounds.width / bounds.height,
        fits: bounds.left >= frame.left - 1 && bounds.right <= frame.right + 1 &&
          bounds.top >= frame.top - 1 && bounds.bottom <= frame.bottom + 1 &&
          document.documentElement.scrollWidth <= window.innerWidth,
        sameImage: node.currentSrc === node.closest("a")?.href,
      };
    });
    expect(size.original).toEqual([1684, 1696]);
    expect(size.ratio).toBeCloseTo(1684 / 1696, 2);
    expect(size.fits).toBe(true);
    expect(size.sameImage).toBe(true);
    await expect(image).toBeInViewport({ ratio: 1 });
    await expect(page.locator('article a[href="/demo"]')).toBeInViewport({ ratio: 1 });
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.getByRole("link", { name: "View full Field Observation screenshot" }).click();
  await expect(page).toHaveURL(/field-observation.*\.png$/);
  await page.goBack();
  await expect(page).toHaveURL(/chapter=4$/);
  await page.locator('article a[href="/demo"]').click();
  await expect(page.getByRole("heading", { name: "Explore AutConnect" })).toBeVisible();
});
