import { expect, test } from "@playwright/test"

/** What the Admin shows in place of a page that cannot open. */
const ERROR_TITLE = "An error occurred"

// Nothing here is saved, as the singletons have one document for the whole run.
test.describe(
  "the addresses of a singleton's sections",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E6" },
  },
  () => {
    test("a section edited in a drawer opens by the address of its drawer alone", async ({
      page,
    }) => {
      await test.step("its drawer opens with its own fields", async () => {
        await page.goto("/app/cms/settings/sections/settings/note/edit")
        const drawer = page.getByRole("dialog")
        await expect(
          drawer.getByRole("textbox", { name: /^Featured note/ })
        ).toBeVisible()
        await expect(
          drawer.getByRole("textbox", { name: /^Title/ })
        ).toBeHidden()
      })

      await test.step("it has no page of its own", async () => {
        await page.goto("/app/cms/settings/settings/singleton/note")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })

      await test.step("the singleton has no page", async () => {
        await page.goto("/app/cms/settings/settings/singleton")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })
    })

    test("a section that shares the singleton's page opens by the address of that page alone", async ({
      page,
    }) => {
      await test.step("the singleton's page opens with every section", async () => {
        await page.goto("/app/cms/faq/faq/singleton")
        await expect(
          page.getByRole("textbox", { name: /^Title/ })
        ).toBeVisible()
        await expect(
          page.getByRole("button", { name: "Add block" })
        ).toBeVisible()
      })

      await test.step("it has no page of its own", async () => {
        await page.goto("/app/cms/faq/faq/singleton/questions")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })

      await test.step("it has no drawer", async () => {
        await page.goto("/app/cms/faq/sections/faq/faq/edit")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })
    })

    test("a section the singleton does not have opens nowhere", async ({
      page,
    }) => {
      for (const address of [
        "/app/cms/settings/sections/settings/missing/edit",
        "/app/cms/faq/faq/singleton/missing",
      ]) {
        await test.step(address, async () => {
          await page.goto(address)
          await expect(page.getByText(ERROR_TITLE)).toBeVisible()
        })
      }
    })
  }
)
