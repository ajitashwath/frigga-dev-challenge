import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:4174",
    channel: process.platform === "win32" ? "msedge" : undefined,
  },
  webServer: {
    command: "node server/index.js",
    env: { PORT: "4174", TEMP_DB: "1", MONGODB_URI: "" },
    url: "http://127.0.0.1:4174/api/applications",
    timeout: 240000,
  },
});
