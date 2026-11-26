import { test, expect } from "@playwright/test";

test("manages a gallery through rename and delete", async ({ page }) => {
  test.setTimeout(45_000);

  // Use unique values so repeated test runs do not conflict.
  const runId = Date.now().toString().slice(-8);
  const username = `gallery-e2e-${runId}`;
  const password = "Playwright123!";
  const originalTitle = `Gallery ${runId}`;
  const renamedTitle = `Renamed Gallery ${runId}`;

  // Register a fresh user so the test starts with an isolated account.
  await page.goto("/create-account");

  const createAccountButton = page.getByRole("button", {
    name: "Create account",
    exact: true,
  });

  const createAccountForm = createAccountButton.locator("xpath=ancestor::form");

  const usernameInput = createAccountForm.getByLabel("Username");
  const passwordInput = createAccountForm.getByLabel("Password");

  await usernameInput.fill(username);
  await passwordInput.fill(password);

  await expect(usernameInput).toHaveValue(username);
  await expect(passwordInput).toHaveValue(password);

  await createAccountButton.click();

  await expect(page).toHaveURL(/\/profile$/);

  await expect(
    page.getByRole("heading", {
      name: "Your Gallery",
    }),
  ).toBeVisible();

  // Create a new gallery.
  await page.getByRole("button", { name: "Create gallery" }).click();

  await expect(
    page.getByRole("heading", {
      name: "Create a new gallery",
    }),
  ).toBeVisible();

  await page
    .getByRole("dialog", { name: "Create a new gallery" })
    .getByLabel("Gallery name")
    .fill(originalTitle);

  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();

  const galleryLink = page.getByRole("link").filter({
    hasText: originalTitle,
  });

  await expect(galleryLink).toBeVisible();

  await galleryLink.click();

  await expect(page).toHaveURL(/\/galleries\/.+/);

  await expect(
    page.getByRole("heading", {
      name: originalTitle,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  // Enter edit mode before renaming the gallery.
  await page
    .getByRole("button", {
      name: "Edit gallery",
      exact: true,
    })
    .click();

  await page
    .getByRole("button", {
      name: "Rename gallery",
    })
    .click();

  const galleryNameInput = page.getByLabel("Gallery name");

  await expect(galleryNameInput).toHaveValue(originalTitle);

  await galleryNameInput.fill(renamedTitle);

  await page
    .getByRole("button", {
      name: "Save",
      exact: true,
    })
    .click();

  // Verify that the renamed title is persisted and rendered.
  await expect(
    page.getByRole("heading", {
      name: renamedTitle,
      exact: true,
      level: 1,
    }),
  ).toBeVisible();

  await expect(
    page.getByRole("status").getByText("Gallery name updated."),
  ).toBeVisible();

  // Delete the gallery while still in edit mode.
  await page
    .getByRole("button", {
      name: "Delete gallery",
      exact: true,
    })
    .click();

  const deleteDialog = page.getByRole("dialog", {
    name: "Delete gallery?",
  });

  await expect(deleteDialog).toBeVisible();

  await expect(
    deleteDialog.getByText(`Delete “${renamedTitle}”? This cannot be undone.`, {
      exact: false,
    }),
  ).toBeVisible();

  await deleteDialog
    .getByRole("button", {
      name: "Delete gallery",
      exact: true,
    })
    .click();

  // Successful deletion redirects back to the profile page.
  await expect(page).toHaveURL(/\/profile$/);

  await expect(
    page.getByRole("status").getByText("Gallery deleted."),
  ).toBeVisible();

  // The deleted gallery should no longer be listed on the profile.
  await expect(
    page.getByRole("link").filter({
      hasText: renamedTitle,
    }),
  ).toHaveCount(0);
});
