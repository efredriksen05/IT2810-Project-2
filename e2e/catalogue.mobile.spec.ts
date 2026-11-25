import { expect, test } from "@playwright/test";

test("keeps catalogue results and keyboard focus through mobile navigation", async ({
  page,
}) => {
  await page.goto("/");
  const explore = page.getByRole("button", { name: "Scroll to filters" });
  await explore.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("region", { name: "Artworks", exact: true }),
  ).toBeFocused();

  const filter = page.getByRole("button", { name: "Filter", exact: true });
  await page.keyboard.press("Tab");
  await expect(filter).toBeFocused();
  await page.keyboard.press("Enter");

  const panel = page.getByRole("dialog", { name: "Artwork filters" });
  const sortSection = panel.getByRole("button", { name: "Sort", exact: true });
  await expect(sortSection).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    panel.getByRole("button", { name: "Close filters" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(sortSection).toBeFocused();

  const originSection = panel.getByRole("button", {
    name: "Around the world",
  });
  await originSection.focus();
  await page.keyboard.press("Enter");
  // The seed has only a few origins, so they are shown directly as checkboxes.
  const origins = panel.getByRole("group", { name: "Origin" });
  const origin = origins.getByRole("checkbox", {
    name: "E2E Test Country (14)",
  });
  await expect(origin).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(origins.getByRole("checkbox").first()).toBeFocused();
  // Tab through at most the five direct choices to reach the test origin.
  for (
    let step = 0;
    step < 5 &&
    !(await origin.evaluate((element) => element === document.activeElement));
    step++
  ) {
    await page.keyboard.press("Tab");
  }
  await expect(origin).toBeFocused();
  await page.keyboard.press("Space");
  await expect(origin).toBeChecked();

  const results = page.getByRole("list", { name: "Artwork results" });
  const titles = results.getByRole("heading", { level: 3 });
  const title = (number: number) =>
    `E2E Study ${String(number).padStart(2, "0")}`;
  await expect(page).toHaveURL(/origin=E2E\+Test\+Country/);
  await expect(titles).toHaveText(
    Array.from({ length: 12 }, (_, index) => title(index + 1)),
  );

  await sortSection.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("combobox", { name: "Sort by" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/sort=TITLE_DESC/);
  await expect(titles).toHaveText(
    Array.from({ length: 12 }, (_, index) => title(14 - index)),
  );

  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(filter).toBeFocused();

  const pagination = page.getByRole("navigation", {
    name: "Artwork pagination",
  });
  const secondPage = pagination.getByRole("button", { name: "Page 2" });
  await secondPage.focus();
  await page.keyboard.press("Enter");
  await expect(titles).toHaveText([title(2), title(1)]);
  await expect(secondPage).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("region", { name: "Artworks", exact: true }),
  ).toBeFocused();

  const catalogueUrl = new URL(page.url());
  expect(Object.fromEntries(catalogueUrl.searchParams)).toEqual({
    origin: "E2E Test Country",
    sort: "TITLE_DESC",
    page: "2",
  });

  const artwork = results.getByRole("link").filter({
    has: page.getByRole("heading", { name: title(2), exact: true }),
  });
  await page.keyboard.press("Tab");
  await expect(filter).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Open search" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(artwork).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: title(2), level: 1 }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("link", { name: "Back to catalogue" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(catalogueUrl.href);
  await expect(titles).toHaveText([title(2), title(1)]);
  await expect(secondPage).toHaveAttribute("aria-current", "page");
  await expect(artwork).toBeFocused();
});
