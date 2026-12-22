import { expect, test } from "@playwright/test";

for (const fixture of ["app", "demo"] as const) {
  test(`${fixture} documentation clears the full orbit and utility dock on tablets`, async ({ page }) => {
    await page.route("**/*", (route) => {
      const request = route.request();
      const path = new URL(request.url()).pathname;
      if (request.method() !== "GET" || path.startsWith("/api/")) return route.abort();
      return route.continue();
    });
    await page.setViewportSize({ width: 941, height: 720 });
    if (fixture === "demo") {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto("/demo");
      // Wait for the demo to apply its light theme before activating a server-rendered button.
      await page.waitForFunction(() => document.documentElement.style.colorScheme === "light");
      await page.getByRole("button", { name: /^Speech/ }).click();
    } else {
      await page.goto("/dev/dashboard-continuity?owners=1&orbit=1&role=occupational");
    }
    await page.getByRole("button", { name: "Add your note" }).click();
    const menu = page.getByRole("menu", { name: "Documentation" });
    await expect(menu).toBeVisible();
    await expect(menu).toHaveCSS("animation-name", "provider-action-popover-in");
    await menu.evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
      await document.fonts.ready;
    });

    for (const [width, height] of [[941, 720], [941, 520], [1024, 768], [701, 640], [768, 1024], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => menu.evaluate((node) => {
        const rect = node.getBoundingClientRect();
        const badges = document.querySelectorAll(
          ".client-orbit-canvas :is(.glass-provider-badge, .glass-client-badge, .provider-action-hit-target)",
        );
        const utilities = document.querySelectorAll(".dashboard-utility-footer-region button");
        const clear = [...badges, ...utilities].every((element) => {
          const box = element.getBoundingClientRect();
          return !box.width || box.right <= rect.left || box.left >= rect.right ||
            box.bottom <= rect.top || box.top >= rect.bottom;
        });
        const readable = [...node.querySelectorAll("button, a")].every(
          (row) => row.scrollWidth <= row.clientWidth + 1 && row.scrollHeight <= row.clientHeight + 1,
        );
        return badges.length > 1 && utilities.length > 0 && clear && readable &&
          rect.left >= innerWidth / 2 && rect.right <= innerWidth &&
          rect.top >= 0 && rect.bottom <= innerHeight;
      }), { message: `${fixture} menu at ${width}×${height}` }).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });
}
