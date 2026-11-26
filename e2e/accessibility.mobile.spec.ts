import { expect, test } from "@playwright/test";
import { expectNoViolations, useTheme } from "./helpers/accessibility";

for (const theme of ["light", "dark"] as const) {
  test(`mobile catalogue has no accessibility violations in the ${theme} theme`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await page.goto("/");
    const results = page.getByRole("list", { name: "Artwork results" });
    await expect(results.getByRole("article").first()).toBeVisible();
    await expectNoViolations(page, "mobile catalogue");

    await page.getByRole("button", { name: "Explore the collection" }).click();
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "Artwork filters" }),
    ).toBeVisible();
    await expectNoViolations(page, "mobile filters");

    await page.keyboard.press("Escape");
    await results.getByRole("link").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoViolations(page, "mobile artwork");
  });
}

// 320 CSS pixels is the width of a 1280 pixel window zoomed to 400 %. Content
// must reflow to fit without scrolling sideways.
test("pages and dialogs fit a 320 pixel wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });

  async function expectNoSidewaysScroll(name: string) {
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow, `${name} scrolls sideways`).toBe(0);
  }

  await page.goto("/");
  await expect(
    page
      .getByRole("list", { name: "Artwork results" })
      .getByRole("article")
      .first(),
  ).toBeVisible();
  await expectNoSidewaysScroll("catalogue");

  await page
    .getByRole("list", { name: "Artwork results" })
    .getByRole("link")
    .first()
    .click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expectNoSidewaysScroll("artwork");

  await page.goto("/login");
  await expectNoSidewaysScroll("login");
  await page.getByRole("button", { name: "Use test account" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expectNoSidewaysScroll("profile");

  await page.getByRole("button", { name: "Create gallery" }).click();
  const dialog = page.getByRole("dialog", { name: "Create a new gallery" });
  await expect(dialog.getByRole("button", { name: "Create" })).toBeInViewport();
  await expectNoSidewaysScroll("create gallery dialog");
});
