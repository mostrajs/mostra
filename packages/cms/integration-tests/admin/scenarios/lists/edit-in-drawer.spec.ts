import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a list edited in a drawer",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E17" },
  },
  () => {
    test("a changed field is sent with the rest of its section", async ({
      page,
    }) => {
      await createDocument(page.request, "menu_link", {
        label: "Help center",
        url: "https://example.com/help",
      })
      const drawer = page.getByRole("dialog")

      await test.step("open the row's drawer", async () => {
        await page.goto("/app/cms/site_settings")
        await page
          .getByRole("cell", { name: "Help center", exact: true })
          .click()
        await expect(drawer).toBeVisible()
      })

      await test.step("change the label and save", async () => {
        await drawer.getByRole("textbox", { name: /^Label/ }).fill("Support")

        expect(await saveDocument(page, drawer)).toEqual({
          label: "Support",
          url: "https://example.com/help",
          mostra_base_version: null,
        })
      })

      await test.step("the drawer closes over the table with the new label", async () => {
        await expect(drawer).toBeHidden()
        await expect(
          page.getByRole("cell", { name: "Support", exact: true })
        ).toBeVisible()
      })
    })
  }
)
