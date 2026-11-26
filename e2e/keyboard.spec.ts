import { expect, test } from "@playwright/test";

test("skips to the catalogue and moves focus between pages with the keyboard", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Artex");

  // The skip link is the first stop and jumps past the hero
  const skipLink = page.getByRole("link", { name: "Skip to the catalogue" });
  await expect(skipLink).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#catalogue-controls")).toBeFocused();
  await expect(page).toHaveURL("/");

  // Opening an artwork names the tab after it and focuses its heading
  const firstArtwork = page.locator("#artwork-catalogue article a").first();
  const title = (await firstArtwork.locator("h3").innerText()).trim();
  await firstArtwork.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle(`${title} | Artex`);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  // Going back returns focus to the artwork that was opened
  await page.getByRole("link", { name: "Back to catalogue" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveTitle("Artex");
  await expect(firstArtwork).toBeFocused();

  // The login page has a named back link and focuses its heading
  await page.goto("/login");
  await expect(page).toHaveTitle("Log in | Artex");
  await expect(
    page.getByRole("heading", { level: 1, name: "Login" }),
  ).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Back to catalogue" }),
  ).toBeVisible();
});
