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

test("paginates profile galleries while the artwork picker can still see all of them", async ({
  page,
}) => {
  const username = `paging-${Date.now()}`;
  const password = "Playwright123!";

  async function graphql(query: string, token?: string) {
    const response = await page.request.post("/graphql", {
      data: { query },
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    expect(response.ok()).toBe(true);
    const body = await response.json();
    expect(body.errors).toBeUndefined();
    return body.data;
  }

  await graphql(
    `mutation { register(username: "${username}", password: "${password}") { id } }`,
  );
  const {
    login: { token },
  } = await graphql(
    `mutation { login(username: "${username}", password: "${password}") { token } }`,
  );
  const { artworks } = await graphql(
    "{ artworks(limit: 1, offset: 0) { artworks { id } } }",
  );
  const artworkId = artworks.artworks[0].id;
  const { oldest } = await graphql(
    `mutation {
    oldest: createGallery(title: "Oldest gallery") { id }
    ${Array.from({ length: 12 }, (_, index) => `g${index}: createGallery(title: "New gallery ${index + 1}") { id }`).join("\n")}
  }`,
    token,
  );
  await graphql(
    `mutation { addArtworkToGallery(galleryId: "${oldest.id}", artworkId: ${artworkId}) { id } }`,
    token,
  );

  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Login", exact: true }).click();

  const pagination = page.getByRole("navigation", {
    name: "Gallery pagination",
  });
  await expect(pagination).toContainText("Page 1 of 2");
  const oldestGallery = page.getByRole("heading", { name: "Oldest gallery" });
  await expect(
    page.getByRole("heading", { name: /^New gallery / }),
  ).toHaveCount(12);
  await expect(oldestGallery).toHaveCount(0);
  await pagination.getByRole("button", { name: "Next" }).click();
  await expect(oldestGallery).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /^New gallery / }),
  ).toHaveCount(0);
  await expect(
    pagination.getByRole("button", { name: "Page 2" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(pagination.getByRole("button", { name: "Next" })).toBeDisabled();

  await page.goto(`/artworks/${artworkId}`);
  await page.getByRole("button", { name: "Add artwork to gallery" }).click();
  const picker = page.getByRole("dialog", { name: "Add to gallery" });
  const savedGallery = picker.getByRole("listitem").filter({
    hasText: "Oldest gallery",
  });
  await expect(savedGallery.getByText("Already added")).toBeVisible();
  await expect(
    picker.getByRole("button", { name: "New gallery 12" }),
  ).toBeVisible();
});
