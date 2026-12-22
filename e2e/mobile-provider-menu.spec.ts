import { expect, test, type Page } from "@playwright/test";

test.use({ hasTouch: true });

async function choose(page: Page, perspective: string) {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/demo");
  // Wait for the demo to apply its light theme before activating a server-rendered button.
  await page.waitForFunction(() => document.documentElement.style.colorScheme === "light");
  await page.getByRole("button", { name: new RegExp("^" + perspective) }).tap();
  return page.getByRole("button", { name: "Add your note" });
}

const cases = [
  ["Speech", "Kit L", 390, 844, "Speech Progress", "targets"],
  ["Occupational", "Uma R", 320, 568, "Sensory Observation", "extra"],
  ["Supervisor", "Iris B", 375, 667, "Field Observation", "field"],
  ["Behavior", "Lev P", 360, 740, "A-B-C Data", "abcEntry"],
  ["Educator", "Nia M", 430, 932, "Classroom Progress", "targets"],
  ["Parent", "Alex D", 412, 915, "Evening Context", "context"],
] as const;

for (const [role, name, width, height, action, screen] of cases) {
  test(`${role} (${name}) phone sheet centers, dismisses and opens ${action}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const plus = await choose(page, role);
    const sheet = page.getByRole("menu", { name: "Documentation" });
    await plus.tap();
    await expect(sheet).toBeVisible();
    await sheet.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((a) => a.finished));
    });
    const box = (await sheet.boundingBox())!;
    expect(box.width).toBe(width - 24);
    expect(box.height).toBeLessThan(height);
    expect(box.x + box.width / 2).toBeCloseTo(width / 2, 0);
    expect(box.y + box.height).toBeCloseTo(height - 68, 0);
    for (const item of await sheet.getByRole("button").all()) {
      const rect = (await item.boundingBox())!;
      expect(rect.height).toBeGreaterThanOrEqual(48);
      expect(rect.x).toBeGreaterThanOrEqual(box.x);
      expect(rect.x + rect.width).toBeLessThanOrEqual(box.x + box.width);
    }
    await page.keyboard.press("Escape");
    await expect(plus).toBeFocused();
    await plus.tap();
    await expect(sheet).toBeVisible();
    await page.touchscreen.tap(6, height / 2);
    await expect(sheet).toBeHidden();
    await plus.tap();
    await sheet.getByRole("button", { name: action, exact: true }).tap();
    await expect(sheet).toBeHidden();
    await expect(page.locator(`[data-screen="${screen}"]`)).toBeVisible();
  });
}

test("keyboard navigation, reduced motion and short screens", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 568, height: 320 });
  const plus = await choose(page, "Speech");
  await plus.press("Enter");
  const sheet = page.getByRole("menu", { name: "Documentation" });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByText("Speech Progress")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(sheet.getByText("Communication Observation")).toBeFocused();
  await page.keyboard.press("End");
  await expect(sheet.getByText("View Notes")).toBeFocused();
  await expect(sheet.getByText("View Notes")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(plus).toBeFocused();
  await page.keyboard.press("Space");
  await sheet.getByText("View Notes").press("Enter");
  await expect(page.locator('[data-screen="note"]')).toBeVisible();
});

test("reverts to the demo corner layout above the phone breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const plus = await choose(page, "Speech");
  await plus.tap();
  const menu = page.getByRole("menu", { name: "Documentation" });
  await expect(page.locator("[data-provider-sheet] .provider-action-menu")).toBeVisible();
  for (const width of [701, 768, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await expect(page.locator("[data-provider-sheet] .provider-action-menu")).toBeHidden();
    await expect(menu).toHaveCSS("animation-name", "provider-action-popover-in");
    await expect(menu).toHaveCSS("right", /^(?:[89]|1[0-6])(\.\d+)?px$/);
    await expect(menu).toHaveCSS("bottom", "68px");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator("[data-provider-sheet] .provider-action-menu")).toBeVisible();
  await expect(menu.getByText("Speech Progress")).toBeFocused();
});

test("guided playback still advances through the phone menu", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await choose(page, "Speech");
  const menu = page.getByRole("menu", { name: "Documentation" });
  await expect(menu).toBeVisible();
  await expect(page.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await expect(page.locator('[data-screen="targets"]')).toBeVisible();
});

test("phone sheet matches the dashboard fixture through entry and dismissal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/*", (route) => {
    const request = route.request();
    return request.method() === "GET" && !new URL(request.url()).pathname.startsWith("/api/")
      ? route.continue() : route.abort();
  });
  async function measure() {
    const menu = page.getByRole("menu", { name: "Documentation" });
    await expect(menu).toBeVisible();
    const appearance = await menu.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
      const style = getComputedStyle(node);
      const row = getComputedStyle(node.querySelector("button")!);
      const backdrop = getComputedStyle(document.querySelector(".provider-action-menu-backdrop")!);
      return {
        box: node.getBoundingClientRect().toJSON(),
        surface: [style.background, style.backdropFilter, style.borderRadius, style.boxShadow, style.padding],
        row: [row.font, row.minHeight, row.color],
        backdrop: [backdrop.background, backdrop.backdropFilter],
        entry: [style.animationName, style.animationDuration, style.animationTimingFunction],
      };
    });
    await page.keyboard.press("Escape");
    const closing = page.locator(".provider-action-menu--closing");
    await expect(closing).toHaveCSS("animation-name", "provider-action-sheet-out");
    await expect(closing).toHaveCount(0);
    await expect(menu).toBeHidden();
    return appearance;
  }
  await page.goto("/dev/dashboard-continuity?owners=1&orbit=1&role=occupational");
  await page.getByRole("button", { name: "Add your note" }).tap();
  const dashboard = await measure();
  const plus = await choose(page, "Occupational");
  await plus.tap();
  expect(await measure()).toEqual(dashboard);
});

test("focus leaves Kit's sheet before dismissal and follows View Notes", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 440, height: 956 });
  const warnings: string[] = [];
  if (browserName === "chromium") {
    const session = await page.context().newCDPSession(page);
    session.on("Log.entryAdded", ({ entry }) => {
      if (/blocked aria-hidden/i.test(entry.text)) warnings.push(entry.text);
    });
    await session.send("Log.enable");
    await session.send("Accessibility.enable");
  }
  const plus = await choose(page, "Speech");
  for (const action of ["Escape", "View Notes"]) {
    await plus.tap();
    const menu = page.getByRole("menu", { name: "Documentation" });
    await expect(menu.getByText("Speech Progress")).toBeFocused();
    await page.keyboard.press("End");
    const notes = menu.getByText("View Notes");
    await expect(notes).toBeFocused();
    await menu.evaluate((node) => {
      delete node.parentElement!.dataset.focusAtExit;
      const observer = new MutationObserver(() => {
        if (!node.hasAttribute("inert")) return;
        observer.disconnect();
        node.parentElement!.dataset.focusAtExit = node.contains(document.activeElement) ? "inside" : "outside";
      });
      observer.observe(node, { attributes: true, attributeFilter: ["inert"] });
    });
    if (action === "Escape") await page.keyboard.press("Escape");
    else await notes.tap();
    await expect(page.locator("[data-provider-sheet]")).toHaveAttribute("data-focus-at-exit", "outside");
    await expect(page.locator(".provider-action-menu")).toHaveCount(0);
    await expect(action === "Escape" ? plus : page.locator('[data-screen="note"]')).toBeFocused();
  }
  expect(warnings).toEqual([]);
});
