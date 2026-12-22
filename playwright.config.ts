import { defineConfig } from "@playwright/test";

// Uses the installed Edge, so no browser is downloaded. Run with `npm run test:e2e`.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  use: { baseURL: "http://localhost:5287", channel: "msedge" },
  webServer: { command: "npx vite --port 5287 --strictPort", url: "http://localhost:5287" },
});
