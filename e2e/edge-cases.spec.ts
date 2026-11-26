import { expect, test, type Page } from "@playwright/test";

// Unusual use of the catalogue and invalid addresses. The E2E database has 65
// artworks: 50 from the collection and 15 "E2E Study" artworks, 14 of them
// from Norway.
const TOTAL = 65;

function results(page: Page) {
  return page.getByRole("list", { name: "Artwork results" });
}

async function search(page: Page, text: string) {
  const field = page
    .getByRole("searchbox", { name: /search artworks/i })
    .first();
  await field.fill(text);
  await field.press("Enter");
}

const noMatches = /No artworks match your search and filters/;

test.beforeEach(async ({ page }) => {
  // Fails the test if any input ever makes the page run a script or alert
  page.on("dialog", (dialog) => {
    throw new Error(`Unexpected dialog: ${dialog.message()}`);
  });
});

test("a search without matches explains it and Clear all brings everything back", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText(`${TOTAL} results`)).toBeVisible();

  await search(page, "zzqqxx");
  await expect(page.getByText(noMatches)).toBeVisible();
  await expect(page.getByText("0 results")).toBeVisible();

  await page.getByRole("button", { name: "Show filters" }).click();
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.getByText(`${TOTAL} results`)).toBeVisible();
  await expect(page).toHaveURL(/\/$/);
});

for (const text of [".*", "<script>alert(1)</script>", "🎨", '{"$gt": ""}']) {
  test(`searching for ${text} is treated as plain text`, async ({ page }) => {
    await page.goto("/");
    await search(page, text);
    await expect(page.getByText(noMatches)).toBeVisible();
    // The search is kept in the address and in the field
    await expect(page).toHaveURL(/search=/);
    await expect(
      page.getByRole("searchbox", { name: /search artworks/i }).first(),
    ).toHaveValue(text);
  });
}

test("a very long search does not break the layout", async ({ page }) => {
  await page.goto("/");
  await search(page, "monet ".repeat(200).trim());
  await expect(page.getByText(noMatches)).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBe(0);
});

test("many filters at once survive a reload and the back button", async ({
  page,
}) => {
  await page.goto("/?search=study&origin=Norway&sort=TITLE_DESC");
  const titles = results(page).getByRole("heading", { level: 3 });
  await expect(page.getByText("14 results")).toBeVisible();
  await expect(titles.first()).toHaveText("E2E Study 14");

  await page.reload();
  await expect(page.getByText("14 results")).toBeVisible();
  await expect(titles.first()).toHaveText("E2E Study 14");

  // Opening an artwork and going back keeps every filter
  await results(page).getByRole("link").first().click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "E2E Study 14",
  );
  await page.goBack();
  await expect(page).toHaveURL(/search=study/);
  await expect(page).toHaveURL(/origin=Norway/);
  await expect(page).toHaveURL(/sort=TITLE_DESC/);
  await expect(page.getByText("14 results")).toBeVisible();
});

test("the last page works and a page past it goes to the last page", async ({
  page,
}) => {
  const pagination = page.getByRole("navigation", {
    name: "Artwork pagination",
  });

  await page.goto("/?page=6");
  await expect(pagination).toContainText("Page 6 of 6");
  await expect(results(page).getByRole("article")).toHaveCount(TOTAL - 60);
  await expect(pagination.getByRole("button", { name: "Next" })).toBeDisabled();

  // Also numbers so large that the offset would not fit in a GraphQL Int
  for (const pageNumber of ["999", "999999999", "1e400"]) {
    await page.goto(`/?page=${pageNumber}`);
    await expect(page).toHaveURL(/page=6$/);
    await expect(pagination).toContainText("Page 6 of 6");
    await expect(page.getByText(noMatches)).toBeHidden();
  }
});

test("invalid values in the address are ignored", async ({ page }) => {
  await page.goto(
    "/?sort=NOPE&period=LATER&dateFrom=1800.5&dateTo=99999999999&page=abc&artPeriod=",
  );
  await expect(page.getByText(`${TOTAL} results`)).toBeVisible();
  await expect(results(page).getByRole("article")).toHaveCount(12);
});

test("invalid artwork IDs and unknown addresses show a helpful page", async ({
  page,
}) => {
  for (const id of ["abc", "1.5", "99999999999", "999999"]) {
    await page.goto(`/artworks/${id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Artwork not found" }),
    ).toBeVisible();
    await expect(page).toHaveTitle("Artwork not found | Artex");
  }

  await page.goto("/this-page-does-not-exist");
  await expect(
    page.getByRole("heading", { level: 1, name: "Page not found" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Go to the catalogue" }).click();
  await expect(page.getByText(`${TOTAL} results`)).toBeVisible();
});

test("a gallery that does not exist says so", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Use test account" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  for (const id of ["not-an-id", "000000000000000000000000"]) {
    await page.goto(`/galleries/${id}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Gallery not found" }),
    ).toBeVisible();
  }
});

test("opening the filter panel the first time keeps the scroll position", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText(`${TOTAL} results`)).toBeVisible();
  await page.evaluate(() =>
    document.getElementById("catalogue-controls")?.scrollIntoView(),
  );
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Show filters" }).click();
  await expect(
    page.getByRole("button", { name: "Hide filters" }),
  ).toBeVisible();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});
