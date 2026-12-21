import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a list without drafts edited on its page",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E10 and E17",
    },
  },
  () => {
    test("a save of one section sends nothing of the other", async ({
      page,
    }) => {
      await createDocument(page.request, "post_tag", {
        name: "Spicy",
        description: "Hot dishes",
      })

      await test.step("open the document's page", async () => {
        await page.goto("/app/cms/post_tag")
        await page.getByRole("cell", { name: "Spicy", exact: true }).click()
        await expect(
          page.getByRole("heading", { name: "Spicy", level: 1 })
        ).toBeVisible()
      })

      await test.step("change the name and save", async () => {
        await page.getByRole("textbox", { name: /^Name/ }).fill("Mild")

        expect(await saveDocument(page)).toEqual({
          name: "Mild",
          mostra_base_version: null,
        })
      })

      await test.step("the other section is stored as it was", async () => {
        await page.reload()
        await expect(page.getByRole("textbox", { name: /^Name/ })).toHaveValue(
          "Mild"
        )
        await expect(
          page.getByRole("textbox", { name: /^Description/ })
        ).toHaveValue("Hot dishes")
      })
    })
  }
)
