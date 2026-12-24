import "dotenv/config";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Uji integrasi memakai satu basis data bersama (partku_test), jadi berkas uji dijalankan berurutan.
    fileParallelism: false,
    // Uji memakai basis data terpisah (partku_test), bukan data demo di partku.
    env: {
      NODE_ENV: "test",
      SESSION_SECRET: "rahasia-khusus-uji-minimal-32-karakter",
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        "postgresql://partku:partku@localhost:5432/partku_test",
    },
  },
});
