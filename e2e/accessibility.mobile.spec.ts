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
