import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Starts the page in the light or dark theme
export async function useTheme(page: Page, theme: "light" | "dark") {
  await page.addInitScript((isDarkMode) => {
    localStorage.setItem(
      "artex-theme",
      JSON.stringify({ state: { isDarkMode }, version: 0 }),
    );
  }, theme === "dark");
}

// Checks the page against the WCAG 2.2 A and AA rules and lists each problem
// with the elements it was found on
export async function expectNoViolations(page: Page, name: string) {
  // Waits for panels and fades to finish, so colours are measured at rest
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((animation) => animation.playState !== "running"),
  );

  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const problems = violations.flatMap((violation) =>
    violation.nodes.map(
      (node) =>
        `${violation.id}: ${node.html.slice(0, 100)} ${node.failureSummary ?? ""}`,
    ),
  );
  expect(problems, `Accessibility problems on ${name}`).toEqual([]);
}
