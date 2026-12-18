import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/browser", timeout: 90000, workers: 1,
  use: {baseURL:"http://127.0.0.1:3107", launchOptions:{executablePath:process.env.CHROMIUM_PATH}},
  webServer:{reuseExistingServer: !process.env.CI, command:"npm run start -- -p 3107",url:"http://127.0.0.1:3107", timeout:60000}
});
