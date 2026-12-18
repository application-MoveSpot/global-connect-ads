import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/synthetic",
  fullyParallel: false,
  workers: 1,
  retries: 1,
  timeout: 30_000,
  reporter: [["list"], ["json", { outputFile: "e2e/synthetic/results.json" }]],
});
