import { test, expect } from "@playwright/test";

test("core user flow", async ({ page }) => {
  // The complete flow performs several frontend, backend and database operations.
  test.setTimeout(60_000);

  // Unique values prevent conflicts when the test is run multiple times.
  const runId = Date.now().toString().slice(-8);
  const username = `e2e${runId}`;
  const password = "Playwright123!";
  const galleryTitle = `E2E Gallery ${runId}`;

  // Open the catalogue.
  await page.goto("/");

  const artworkResults = page.getByRole("list", {
    name: "Artwork results",
  });

  await expect(artworkResults).toBeVisible();

  // Use an artwork that already exists in the database instead of
  // hardcoding a title that might change later.
  const firstArtworkHeading = artworkResults
    .getByRole("heading", { level: 3 })
    .first();

  await expect(firstArtworkHeading).toBeVisible();

  const artworkTitle = (await firstArtworkHeading.textContent())?.trim();

  if (!artworkTitle) {
    throw new Error("Could not find an artwork title to use in the E2E test.");
  }

  // Search for the selected artwork.
  const searchInput = page.getByLabel("Search artworks by title or artist");

  await searchInput.fill(artworkTitle);
  await page.getByRole("button", { name: "Search artworks" }).click();

  // Verify that the search is reflected in the URL.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("search"))
    .toBe(artworkTitle);

  await expect(
    artworkResults.getByRole("heading", {
      name: artworkTitle,
      exact: true,
    }),
  ).toBeVisible();

  // Open the filter panel before accessing the sort controls.
  await page.getByRole("button", { name: "Show filters" }).click();

  // Open the sort section inside the filter panel.
  await page.getByRole("button", { name: "Sort" }).click();

  // React Select uses an internal input, so keyboard interaction is more reliable.
  const sortSelect = page.getByLabel("Sort by");

  await sortSelect.focus();
  await sortSelect.press("ArrowDown");

  await page.getByRole("option", { name: "Title: A-Z" }).click();

  // Verify that the selected sorting option is reflected in the URL.
  await expect
    .poll(() => new URL(page.url()).searchParams.get("sort"))
    .toBe("TITLE_ASC");

  // Open the artwork detail page.
  await artworkResults
    .getByRole("heading", {
      name: artworkTitle,
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(/\/artworks\/\d+/);

  await expect(
    page.getByRole("heading", {
      name: artworkTitle,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("button", {
      name: "Add artwork to gallery",
    }),
  ).toBeVisible();

  // Go back to the catalogue and create a new account through the UI.
  await page.getByRole("link", { name: "← Back" }).click();

  // Use the desktop login link specifically because the page contains
  // multiple links with the same accessible name.
  await page
    .getByLabel("Explore Artex")
    .getByRole("link", { name: "Open login" })
    .click();

  await expect(page).toHaveURL(/\/login$/);

  await page.getByRole("link", { name: "Create account" }).click();

  await expect(page).toHaveURL(/\/create-account$/);

  const createAccountButton = page.getByRole("button", {
    name: "Create account",
    exact: true,
  });

  await expect(createAccountButton).toBeEnabled();

  // Scope all registration fields to the exact form containing the submit button.
  const createAccountForm = createAccountButton.locator("xpath=ancestor::form");

  const usernameInput = createAccountForm.getByLabel("Username");
  const passwordInput = createAccountForm.getByLabel("Password");

  await usernameInput.fill(username);
  await passwordInput.fill(password);

  // Verify that the values are present in this exact form.
  await expect(usernameInput).toHaveValue(username);
  await expect(passwordInput).toHaveValue(password);

  const formIsValid = await createAccountForm.evaluate(
    (form: HTMLFormElement) => form.checkValidity(),
  );

  const invalidFields = await createAccountForm.evaluate(
    (form: HTMLFormElement) =>
      Array.from(form.querySelectorAll(":invalid")).map((element) => {
        const input = element as HTMLInputElement;

        return {
          name: input.name,
          value: input.value,
          validationMessage: input.validationMessage,
        };
      }),
  );

  console.log("Invalid fields:", invalidFields);

  expect(formIsValid).toBe(true);

  // Log browser/runtime errors while debugging registration.
  page.on("console", (message) => {
    if (message.type() === "error") {
      console.log("Browser error:", message.text());
    }
  });

  page.on("pageerror", (error) => {
    console.log("Page error:", error.message);
  });

  // Log POST requests to verify that useRegister reaches GraphQL.
  page.on("request", (request) => {
    if (request.method() === "POST") {
      console.log("POST request:", request.url(), request.postData());
    }
  });

  page.on("requestfailed", (request) => {
    console.log("Request failed:", request.url(), request.failure()?.errorText);
  });

  await createAccountButton.click();

  // If the submit handler runs, the button should enter its loading state.
  await expect(
    page.getByRole("button", {
      name: "Creating account...",
      exact: true,
    }),
  ).toBeVisible({
    timeout: 5_000,
  });

  // Successful registration should redirect to the profile.
  // If registration fails, the application should display an alert instead.
  await expect(
    page
      .getByRole("heading", { name: "Your Gallery" })
      .or(page.getByRole("alert")),
  ).toBeVisible({
    timeout: 10_000,
  });

  await expect(page).toHaveURL(/\/profile$/);

  await expect(
    page.getByRole("heading", {
      name: "Your Gallery",
    }),
  ).toBeVisible();

  // Create a gallery for the artwork.
  await page.getByRole("button", { name: "Create gallery" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Create a new gallery",
    }),
  ).toBeVisible();

  await page.getByPlaceholder("Enter gallery title").fill(galleryTitle);

  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  // Wait until the newly created gallery has been fetched and rendered.
  const galleryLink = page.getByRole("link").filter({
    hasText: galleryTitle,
  });

  await expect(galleryLink).toBeVisible();

  // Return to the catalogue while still logged in.
  await page.getByRole("link", { name: "← Back" }).click();

  await expect(page).toHaveURL(/\/$/);

  // Search for the same artwork again.
  await page
    .getByLabel("Search artworks by title or artist")
    .fill(artworkTitle);

  await page.getByRole("button", { name: "Search artworks" }).click();

  await expect(
    page.getByRole("list", { name: "Artwork results" }).getByRole("heading", {
      name: artworkTitle,
      exact: true,
    }),
  ).toBeVisible();

  // Open the artwork again and add it to the newly created gallery.
  await page
    .getByRole("list", { name: "Artwork results" })
    .getByRole("heading", {
      name: artworkTitle,
      exact: true,
    })
    .click();

  await page
    .getByRole("button", {
      name: "Add artwork to gallery",
    })
    .click();

  const addToGalleryDialog = page.getByRole("dialog", {
    name: "Add to gallery",
  });

  await expect(addToGalleryDialog).toBeVisible();

  await addToGalleryDialog
    .getByRole("button", {
      name: galleryTitle,
      exact: true,
    })
    .click();

  // The modal closes after the artwork has successfully been added.
  await expect(addToGalleryDialog).not.toBeVisible();

  // Return to the catalogue and open the profile.
  await page.getByRole("link", { name: "← Back" }).click();

  // Use the desktop profile link specifically because the page contains multiple links with the same accessible name.
  await page
    .getByLabel("Explore Artex")
    .getByRole("link", { name: "Open profile" })
    .click();

  await expect(page).toHaveURL(/\/profile$/);

  // Open the gallery created earlier.
  const createdGalleryLink = page.getByRole("link").filter({
    hasText: galleryTitle,
  });

  await expect(createdGalleryLink).toBeVisible();
  await createdGalleryLink.click();

  await expect(page).toHaveURL(/\/galleries\/.+/);

  await expect(
    page.getByRole("heading", {
      name: galleryTitle,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  // Final assertion: the artwork added earlier is persisted in the gallery.
  await expect(
    page.getByRole("heading", {
      name: artworkTitle,
      exact: true,
      level: 3,
    }),
  ).toBeVisible();
});
