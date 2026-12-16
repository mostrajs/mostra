import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"

test.describe(
  "a select",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E15" },
  },
  () => {
    test("Clear empties it, and is offered only while an option is picked", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Falafel",
        notes: "Soak overnight",
        status: "tested",
      })
      const status = page.getByRole("combobox", { name: /^Kitchen status/ })
      const clear = page.getByRole("option", { name: "Clear" })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await page.getByRole("tab", { name: "Kitchen" }).click()

      await test.step("clear the picked option", async () => {
        await expect(status).toHaveText("Tested")
        await status.click()
        await clear.click()
        await expect(status).toHaveText("Select")
      })

      await test.step("the empty select offers its options alone", async () => {
        await status.click()
        await expect(
          page.getByRole("option", { name: "First try" })
        ).toBeVisible()
        await expect(clear).toBeHidden()
      })

      await test.step("pick an option again", async () => {
        await page.getByRole("option", { name: "First try" }).click()
        await expect(status).toHaveText("First try")
      })
    })

    test("a select whose column cannot be empty has no Clear", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Hummus",
        notes: "Peel the chickpeas",
        status: "tested",
      })
      const difficulty = page.getByRole("combobox", { name: /^Difficulty/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await page.getByRole("tab", { name: "Kitchen" }).click()

      await expect(difficulty).toHaveText("Easy")
      await difficulty.click()
      await expect(page.getByRole("option", { name: "Hard" })).toBeVisible()
      await expect(page.getByRole("option", { name: "Clear" })).toBeHidden()
    })
  }
)
