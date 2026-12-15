import { expect, test } from "@playwright/test"
import { openSection } from "../../utils/page/open-section"
import { saveDocument } from "../../utils/page/save-document"

// The settings have one document for the whole run, so no other file writes to them.
test.describe(
  "a singleton edited in drawers",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E2 and E3",
    },
  },
  () => {
    test("each section is saved alone, the first time too", async ({
      page,
    }) => {
      await page.goto("/app/cms/settings")

      await test.step("save the first section, which creates the document", async () => {
        const drawer = await openSection(page, "Settings")
        await drawer.getByRole("textbox", { name: /^Title/ }).fill("Kitchen")

        expect(await saveDocument(page, drawer)).toEqual({ title: "Kitchen" })
        await expect(drawer).toBeHidden()
      })

      await test.step("save the second section", async () => {
        const drawer = await openSection(page, "Note")
        await drawer
          .getByRole("textbox", { name: /^Featured note/ })
          .fill("Try the soup")

        expect(await saveDocument(page, drawer)).toEqual({
          featured_note: "Try the soup",
          mostra_base_version: null,
        })
        await expect(drawer).toBeHidden()
      })

      await test.step("the cards show both", async () => {
        await expect(page.getByText("Kitchen", { exact: true })).toBeVisible()
        await expect(
          page.getByText("Try the soup", { exact: true })
        ).toBeVisible()
      })
    })
  }
)
