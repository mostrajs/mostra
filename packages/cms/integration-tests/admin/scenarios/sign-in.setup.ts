import { expect, test } from "@playwright/test"
import { ADMIN_USER, SESSION_FILE } from "../app/constants/app"

/** Signs in once, through the login form, and keeps the session for every test. */
test("signs in to the Admin", async ({ page }) => {
  await page.goto("/app/login")
  await page.locator('input[name="email"]').fill(ADMIN_USER.email)
  await page.locator('input[name="password"]').fill(ADMIN_USER.password)
  await page.locator('button[type="submit"]').click()

  await expect(page).not.toHaveURL(/\/login/, { timeout: 60_000 })
  await page.context().storageState({ path: SESSION_FILE })
})
