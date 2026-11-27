import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",

  use: {
    baseURL: "http://localhost:5173",
    trace: "on-first-retry",
  },

  webServer: [
    {
      command:
        "MONGODB_URI=mongodb://127.0.0.1:27018 MONGODB_DB=artex_e2e_test npm run seed:e2e && MONGODB_URI=mongodb://127.0.0.1:27018 MONGODB_DB=artex_e2e_test npm run dev",
      cwd: "./backend",
      url: "http://127.0.0.1:3001",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm run dev",
      cwd: "./frontend",
      url: "http://localhost:5173",
      reuseExistingServer: true,
      timeout: 30_000,
    },
  ],

  projects: [
    {
      name: "chromium",
      testIgnore: "**/*.mobile.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chromium",
      testMatch: "**/*.mobile.spec.ts",
      use: { ...devices["Pixel 7"], reducedMotion: "reduce" },
    },
  ],
});
