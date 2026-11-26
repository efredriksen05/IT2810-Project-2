import { expect, test, type Locator, type Page } from "@playwright/test";

// Opens a dialog from a button with the keyboard, checks that focus moves into
// it, closes it with Escape and checks that focus goes back to the button
async function expectDialogFocus(page: Page, opener: Locator, dialog: Locator) {
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await expect
    .poll(() =>
      dialog.evaluate((node) => node.contains(document.activeElement)),
    )
    .toBe(true);

  // Tab and Shift+Tab do not reach the page behind the open dialog
  for (const key of ["Tab", "Tab", "Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    // Focus may go to the browser's own controls, but never to the page
    // behind the dialog
    expect(
      await dialog.evaluate(
        (node) =>
          node.contains(document.activeElement) ||
          document.activeElement === document.body,
      ),
    ).toBe(true);
  }

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
}

test("signed-out dialogs keep and return keyboard focus", async ({ page }) => {
  await page.goto("/");
  const results = page.getByRole("list", { name: "Artwork results" });
  await expectDialogFocus(
    page,
    results
      .getByRole("button", { name: "Sign in to add this artwork to a gallery" })
      .first(),
    page.getByRole("dialog", { name: "Save artwork to a gallery" }),
  );
});

test("signed-in dialogs and menus keep and return keyboard focus", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Use test account" }).click();
  await expect(page).toHaveURL(/\/profile$/);

  // The options menu opens with Enter and Escape returns to its button
  const options = page.getByRole("button", { name: "Profile options" });
  await options.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Edit profile" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(options).toBeFocused();
  await expect(page.getByRole("button", { name: "Edit profile" })).toBeHidden();

  // The edit dialog is opened from the menu, so focus returns to the menu button
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const editDialog = page.getByRole("dialog", { name: "Edit profile" });
  await expect(editDialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(editDialog).toBeHidden();
  await expect(options).toBeFocused();

  await expectDialogFocus(
    page,
    page.getByRole("button", { name: "Create gallery" }),
    page.getByRole("dialog", { name: "Create a new gallery" }),
  );

  await page.getByRole("link").filter({ hasText: "Inspiration" }).click();
  await page.getByRole("button", { name: "Edit gallery" }).click();
  await expectDialogFocus(
    page,
    page.getByRole("button", { name: "Delete gallery" }),
    page.getByRole("dialog", { name: "Delete gallery?" }),
  );

  await page
    .getByRole("list", { name: "Artwork results" })
    .getByRole("link")
    .first()
    .click();
  await expectDialogFocus(
    page,
    page.getByRole("button", { name: "Add artwork to gallery" }),
    page.getByRole("dialog", { name: "Add to gallery" }),
  );
});

test("the desktop filter panel can be used backwards with Shift+Tab", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Show filters" }).click();
  const panel = page.getByRole("complementary", { name: "Artwork filters" });
  const sort = panel.getByRole("button", { name: "Sort", exact: true });
  await expect(sort).toBeFocused();

  // Forward to Clear all, then all the way back to Sort
  const sections = ["Art periods", "Country", "Time travel", "Artists"];
  for (const name of sections) {
    await page.keyboard.press("Tab");
    await expect(
      panel.getByRole("button", { name, exact: true }),
    ).toBeFocused();
  }
  for (const name of [...sections].reverse().slice(1)) {
    await page.keyboard.press("Shift+Tab");
    await expect(
      panel.getByRole("button", { name, exact: true }),
    ).toBeFocused();
  }
  await page.keyboard.press("Shift+Tab");
  await expect(sort).toBeFocused();
});
