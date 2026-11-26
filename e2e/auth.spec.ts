import { test, expect } from "@playwright/test";

test.describe("authentication", () => {
  test.beforeEach(async ({ page }) => {
    // Start each auth test without a persisted session.
    await page.goto("/");

    await page.evaluate(() => {
      sessionStorage.clear();
    });
  });

  test("redirects unauthenticated users from profile to login", async ({
    page,
  }) => {
    await page.goto("/profile");

    // Protected routes should redirect users without an auth token.
    await expect(page).toHaveURL(/\/login$/);

    await expect(
      page.getByRole("heading", {
        name: "Login",
        level: 1,
      }),
    ).toBeVisible();

    await expect(page.getByLabel("Username")).toBeVisible();
    await expect(page.getByLabel("Password")).toBeVisible();
  });

  test("shows an error when login credentials are invalid", async ({
    page,
  }) => {
    await page.goto("/login");

    const loginButton = page.getByRole("button", {
      name: "Login",
      exact: true,
    });

    const loginForm = loginButton.locator("xpath=ancestor::form");

    const usernameInput = loginForm.getByLabel("Username");
    const passwordInput = loginForm.getByLabel("Password");

    // Use credentials that should not belong to a real account.
    await usernameInput.fill(`invalid-user-${Date.now()}`);
    await passwordInput.fill("DefinitelyWrong123!");

    await expect(usernameInput).not.toHaveValue("");
    await expect(passwordInput).not.toHaveValue("");

    await loginButton.click();

    // The login attempt should fail without navigating away.
    await expect(page).toHaveURL(/\/login$/);

    await expect(page.getByRole("alert")).toBeVisible();

    // Both fields are marked invalid and point screen readers to the error
    for (const input of [usernameInput, passwordInput]) {
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(input).toHaveAccessibleDescription(
        "Incorrect username or password",
      );
    }

    // The form should become usable again after the failed request.
    await expect(
      page.getByRole("button", {
        name: "Login",
        exact: true,
      }),
    ).toBeEnabled();
  });

  test("explains the account requirements next to the fields", async ({
    page,
  }) => {
    await page.goto("/create-account");
    await expect(page.getByLabel("Username")).toHaveAccessibleDescription(
      "3–20 characters",
    );
    await expect(page.getByLabel("Password")).toHaveAccessibleDescription(
      "At least 8 characters",
    );
  });
});
