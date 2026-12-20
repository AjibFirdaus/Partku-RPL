import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Uji memakai basis data terpisah (partku_test), bukan data demo di partku.
    env: {
      NODE_ENV: "test",
      DEV_ROLE: "admin",
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://partku:partku@localhost:5432/partku_test",
    },
  },
});
