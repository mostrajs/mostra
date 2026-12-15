import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a slug",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E14" },
  },
  () => {
    test("an emptied slug follows the new title and is saved with it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Soup",
        notes: "Simmer",
        status: "Tested",
      })
      const slug = page.getByRole("textbox", { name: /^Slug/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("unlock the slug and empty it", async () => {
        await expect(slug).toHaveValue("soup")
        await page.getByRole("button", { name: "Unlock" }).click()
        await slug.fill("")
      })

      await test.step("type a new title, and the slug follows it", async () => {
        await page.getByRole("textbox", { name: /^Title/ }).fill("Tomato soup")
        await expect(slug).toHaveValue("tomato-soup")
      })

      await test.step("save both", async () => {
        expect(await saveDocument(page)).toMatchObject({
          title: "Tomato soup",
          slug: "tomato-soup",
        })
      })
    })
  }
)
