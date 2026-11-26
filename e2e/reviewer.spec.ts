import { expect, test } from "@playwright/test";

// Made with AI to ensure good coverage.
const SAMPLE_GALLERY = "Inspiration";

test("logs in with the test account and opens the sample gallery", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page.getByText("VanGoggi")).toBeVisible();

  await page.getByRole("button", { name: "Use test account" }).click();

  await expect(page).toHaveURL(/\/profile$/);
  const gallery = page.getByRole("link").filter({ hasText: SAMPLE_GALLERY });
  await expect(gallery).toBeVisible();
  await gallery.click();
  await expect(
    page.getByRole("heading", { name: SAMPLE_GALLERY, level: 1 }),
  ).toBeVisible();

  // The shared account cannot be deleted.
  await page.goto("/profile");
  await page.getByRole("button", { name: "Profile options" }).click();
  await expect(page.getByRole("button", { name: "Log out" })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Delete account" }),
  ).toBeHidden();
});

test("continues adding an artwork after logging in from the dialog", async ({
  page,
}) => {
  await page.goto("/");
  const results = page.getByRole("list", { name: "Artwork results" });
  await results
    .getByRole("button", { name: "Sign in to add this artwork to a gallery" })
    .first()
    .click();

  const loginDialog = page.getByRole("dialog", {
    name: "Save artwork to a gallery",
  });
  await loginDialog.getByRole("button", { name: "Use test account" }).click();

  const galleryDialog = page.getByRole("dialog", { name: "Add to gallery" });
  await expect(galleryDialog).toBeVisible();
  await galleryDialog
    .getByRole("button", { name: SAMPLE_GALLERY, exact: true })
    .click();
  await expect(galleryDialog).toBeHidden();
});

test("a quick filter replaces the current search and filters", async ({
  page,
}) => {
  await page.goto("/?search=study&sort=TITLE_DESC");
  await page.getByRole("button", { name: "Show filters" }).click();
  await page.getByRole("button", { name: "Try a filter" }).click();

  const quickFilter = page.getByRole("button", { name: "Egypt's New Kingdom" });
  await expect(quickFilter).toHaveAttribute("aria-pressed", "false");
  await quickFilter.click();

  await expect(quickFilter).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Try a filter" }),
  ).toHaveAccessibleDescription("Egypt's New Kingdom");

  const params = new URL(page.url()).searchParams;
  expect(Object.fromEntries(params)).toEqual({
    origin: "Egypt",
    artPeriod: "New Kingdom",
    period: "BEFORE_1500",
    sort: "YEAR_ASC",
  });
  await expect(
    page.getByRole("searchbox", { name: "Search artworks by title or artist" }),
  ).toHaveValue("");
  await expect(
    page.getByRole("button", { name: "Country" }),
  ).toHaveAccessibleDescription("1 selected");
  await expect(
    page.getByRole("button", { name: "Art periods" }),
  ).toHaveAccessibleDescription("1 selected");

  // Clicking the active quick filter again clears every filter.
  await quickFilter.click();
  await expect(quickFilter).toHaveAttribute("aria-pressed", "false");
  await expect(page).toHaveURL(/\/$/);
});

test("bases the year range on the matching artworks", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Show filters" }).click();
  await page.getByRole("button", { name: "Time travel" }).click();
  const from = page.getByRole("spinbutton", { name: "From year" });
  const to = page.getByRole("spinbutton", { name: "To year" });
  await expect(from).toHaveValue("1754");
  await expect(to).toHaveValue("1931");

  // A search narrows the range to the years of the matching artworks.
  await page
    .getByRole("searchbox", { name: "Search artworks by title or artist" })
    .fill("Bierstadt");
  await page.getByRole("button", { name: "Search artworks" }).click();
  await expect(from).toHaveValue("1861");
  await expect(to).toHaveValue("1890");
});
