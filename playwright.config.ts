import { defineConfig } from "@playwright/test";

const port = process.env.E2E_PORT ?? "5287";

// Uses the installed Edge, so no browser is downloaded. Run with `npm run test:e2e`.
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  use: { baseURL: `http://localhost:${port}`, channel: "msedge" },
  webServer: { command: `npx vite --port ${port} --strictPort`, url: `http://localhost:${port}` },
});
