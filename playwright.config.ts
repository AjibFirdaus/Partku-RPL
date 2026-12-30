import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";
import { E2E_DB } from "./tests/e2e/db.js";

const PORT = 3100;

export default defineConfig({
  testDir: "tests/e2e",
  testMatch: "**/*.spec.ts",
  // Satu basis data dipakai bersama, jadi tes berjalan satu per satu.
  workers: 1,
  globalSetup: "./tests/e2e/global-setup.ts",
  reporter: [["list"], ["html", { open: "never" }], ["json", { outputFile: "test-results/hasil.json" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://localhost:${PORT}`,
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npx tsx src/server.ts",
    port: PORT,
    reuseExistingServer: false,
    env: {
      PORT: String(PORT),
      NODE_ENV: "test",
      DATABASE_URL: E2E_DB,
      SESSION_SECRET: "rahasia-khusus-e2e-minimal-32-karakter",
      STORE_NAME: "Toko Uji",
    },
  },
});
