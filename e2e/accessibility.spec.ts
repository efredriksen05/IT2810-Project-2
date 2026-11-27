import { expect, test } from "@playwright/test";
import { expectNoViolations, useTheme } from "./helpers/accessibility";

for (const theme of ["light", "dark"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await useTheme(page, theme);
    });

    test("public pages have no accessibility violations", async ({ page }) => {
      await page.goto("/");
      const results = page.getByRole("list", { name: "Artwork results" });
      await expect(results.getByRole("article").first()).toBeVisible();
      await expectNoViolations(page, "catalogue");

      await page.getByRole("button", { name: "Show filters" }).click();
      await page.getByRole("button", { name: "Time travel" }).click();
      await expectNoViolations(page, "catalogue with filters");

      await results
        .getByRole("button", {
          name: "Sign in to add this artwork to a gallery",
        })
        .first()
        .click();
      const loginDialog = page.getByRole("dialog", {
        name: "Save artwork to a gallery",
      });
      await expect(loginDialog).toBeVisible();
      await expectNoViolations(page, "sign in dialog");
      await page.keyboard.press("Escape");

      await results.getByRole("link").first().click();
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoViolations(page, "artwork");

      await page.goto("/login");
      await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();
      await expectNoViolations(page, "login");

      await page.goto("/create-account");
      await expect(
        page.getByRole("heading", { name: "Create account" }),
      ).toBeVisible();
      await expectNoViolations(page, "create account");
    });

    test("signed-in pages have no accessibility violations", async ({
      page,
    }) => {
      await page.goto("/login");
      await page.getByRole("button", { name: "Use test account" }).click();
      await expect(page).toHaveURL(/\/profile$/);
      await expect(
        page.getByRole("heading", { level: 3 }).first(),
      ).toBeVisible();
      await expectNoViolations(page, "profile");

      await page.getByRole("button", { name: "Profile options" }).click();
      await expectNoViolations(page, "profile options menu");

      await page.getByRole("button", { name: "Edit profile" }).click();
      await expect(
        page.getByRole("dialog", { name: "Edit profile" }),
      ).toBeVisible();
      await expectNoViolations(page, "edit profile dialog");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Create gallery" }).click();
      await expect(
        page.getByRole("dialog", { name: "Create a new gallery" }),
      ).toBeVisible();
      await expectNoViolations(page, "create gallery dialog");
      await page.keyboard.press("Escape");

      await page.getByRole("link").filter({ hasText: "Inspiration" }).click();
      await expect(
        page.getByRole("heading", { name: "Inspiration", level: 1 }),
      ).toBeVisible();
      await expectNoViolations(page, "gallery");

      await page.getByRole("button", { name: "Edit gallery" }).click();
      await expectNoViolations(page, "gallery in edit mode");

      await page.getByRole("button", { name: "Delete gallery" }).click();
      await expect(page.getByRole("dialog", { name: /delete/i })).toBeVisible();
      await expectNoViolations(page, "delete gallery dialog");
      await page.keyboard.press("Escape");

      await page
        .getByRole("list", { name: "Artwork results" })
        .getByRole("link")
        .first()
        .click();
      await page
        .getByRole("button", { name: "Add artwork to gallery" })
        .click();
      await expect(
        page.getByRole("dialog", { name: "Add to gallery" }),
      ).toBeVisible();
      await expectNoViolations(page, "add to gallery dialog");
    });
  });
}
