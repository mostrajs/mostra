import { expect, test } from "@playwright/test"
import { addOwnSectionPages } from "../../utils/page/add-own-section-pages"

/** What the Admin shows in place of a page that cannot open. */
const ERROR_TITLE = "An error occurred"

// Nothing here is saved, as the singletons have one document for the whole run.
test.describe(
  "the addresses of a singleton's sections",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E1 and E6",
    },
  },
  () => {
    test("a section edited in a drawer opens by the address of its drawer alone", async ({
      page,
    }) => {
      await test.step("its drawer opens with its own field", async () => {
        await page.goto(
          "/app/cms/site_settings/sections/site_settings/main/edit"
        )
        const drawer = page.getByRole("dialog")
        await expect(
          drawer.getByRole("textbox", { name: /^Title/ })
        ).toBeVisible()
        await expect(drawer.getByRole("textbox")).toHaveCount(1)
      })

      await test.step("it has no page of its own", async () => {
        await page.goto("/app/cms/site_settings/site_settings/singleton/main")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })
    })

    test("a section on its own page opens by the address of that page alone", async ({
      page,
    }) => {
      await test.step("its page opens with its own field", async () => {
        await page.goto(
          "/app/cms/site_settings/site_settings/singleton/announcement"
        )
        await expect(
          page.getByRole("textbox", { name: /^Announcement/ })
        ).toBeVisible()
        await expect(page.getByRole("textbox")).toHaveCount(1)
      })

      await test.step("it has no drawer", async () => {
        await page.goto(
          "/app/cms/site_settings/sections/site_settings/announcement/edit"
        )
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })
    })

    test("the singleton's page has only the sections that share it", async ({
      page,
    }) => {
      await test.step("the section without a mode of its own is there, and the others are not", async () => {
        await page.goto("/app/cms/site_settings/site_settings/singleton")
        await expect(
          page.getByRole("heading", { name: "Post", exact: true, level: 2 })
        ).toBeVisible()
        await expect(page.getByRole("textbox", { name: /^Title/ })).toBeHidden()
        await expect(
          page.getByRole("textbox", { name: /^Announcement/ })
        ).toBeHidden()
      })

      await test.step("without a mode on any section, all of them are there", async () => {
        await page.goto("/app/cms/footer/footer/singleton")
        await expect(
          page.getByRole("textbox", { name: /^Title/ })
        ).toBeVisible()
        await expect(
          page.getByRole("button", { name: "Add block" })
        ).toBeVisible()
      })

      await test.step("such a section has no page of its own and no drawer", async () => {
        for (const address of [
          "/app/cms/footer/footer/singleton/columns",
          "/app/cms/footer/sections/footer/footer/edit",
        ]) {
          await page.goto(address)
          await expect(page.getByText(ERROR_TITLE)).toBeVisible()
        }
      })
    })

    test("a singleton without a section that shares its page has no such page", async ({
      page,
    }) => {
      await addOwnSectionPages(page, "site_settings")

      await test.step("the section that shared it opens on a page of its own", async () => {
        await page.goto("/app/cms/site_settings/site_settings/singleton/post")
        await expect(
          page.getByRole("heading", { name: "Post", exact: true, level: 2 })
        ).toBeVisible()
      })

      await test.step("the singleton's page does not open", async () => {
        await page.goto("/app/cms/site_settings/site_settings/singleton")
        await expect(page.getByText(ERROR_TITLE)).toBeVisible()
      })
    })

    test("a section the singleton does not have opens nowhere", async ({
      page,
    }) => {
      for (const address of [
        "/app/cms/site_settings/sections/site_settings/missing/edit",
        "/app/cms/footer/footer/singleton/missing",
      ]) {
        await test.step(address, async () => {
          await page.goto(address)
          await expect(page.getByText(ERROR_TITLE)).toBeVisible()
        })
      }
    })
  }
)
