import path from "path"
import { defineConfig, devices } from "@playwright/test"
import {
  ADMIN_USER,
  APP_PORT,
  APP_URL,
  OUTPUT_DIR,
  SESSION_FILE,
} from "./app/constants/app"

/**
 * Runs the tests of the Admin in a browser, over the plugin's test app. The tests share one database, so they
 * run one at a time and without retries. A test run again would find what it wrote the first time. Every test
 * leaves its steps, a screenshot and a trace in the report, a passed one too.
 */
export default defineConfig({
  testDir: path.join(__dirname, "scenarios"),
  outputDir: path.join(OUTPUT_DIR, "results"),
  workers: 1,
  retries: 0,
  reporter: [
    ["list", { printSteps: true }],
    ["html", { outputFolder: path.join(OUTPUT_DIR, "report"), open: "never" }],
  ],
  // The first pages wait for Vite, which compiles the Admin as a page asks for it.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: APP_URL,
    locale: "en-US",
    actionTimeout: 15_000,
    screenshot: "on",
    trace: "on",
  },
  projects: [
    { name: "sign-in", testMatch: "sign-in.setup.ts" },
    {
      name: "admin",
      testMatch: "*.spec.ts",
      dependencies: ["sign-in"],
      use: { storageState: SESSION_FILE },
    },
  ],
  webServer: {
    command: "bash app/start-app.sh",
    url: `${APP_URL}/health`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      APP_PORT: String(APP_PORT),
      ADMIN_EMAIL: ADMIN_USER.email,
      ADMIN_PASSWORD: ADMIN_USER.password,
    },
  },
})
