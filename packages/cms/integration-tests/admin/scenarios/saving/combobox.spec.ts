import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { getComboboxBox } from "../../utils/page/get-combobox-box"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a combobox",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E15" },
  },
  () => {
    test("a value picked in an empty combobox can be cleared and picked again", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Bibimbap",
        notes: "Season the vegetables",
        status: "tested",
      })
      const dish = page.getByRole("combobox", { name: "Serving dish" })
      const box = getComboboxBox(page, "Serving dish")
      const buttons = box.getByRole("button")
      const bowl = page.getByRole("option", { name: "Bowl" })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("pick an option in the empty field and save", async () => {
        await expect(box).toHaveText("")
        await dish.click()
        await bowl.click()
        await expect(box).toHaveText("Bowl")

        expect(await saveDocument(page)).toMatchObject({ cover: "bowl" })
      })

      await test.step("clear it, and the field is empty and is saved empty", async () => {
        await expect(buttons).toHaveCount(2)
        await buttons.first().click()
        await expect(buttons).toHaveCount(1)
        await expect(box).toHaveText("")

        expect(await saveDocument(page)).toMatchObject({ cover: null })
      })

      await test.step("pick the same option again and save", async () => {
        await dish.click()
        await bowl.click()
        await expect(box).toHaveText("Bowl")

        expect(await saveDocument(page)).toMatchObject({ cover: "bowl" })
      })
    })

    test("a value picked in an empty combobox and cleared again leaves nothing to save", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Japchae",
        notes: "Soak the noodles",
        status: "tested",
      })
      const dish = page.getByRole("combobox", { name: "Serving dish" })
      const box = getComboboxBox(page, "Serving dish")
      const buttons = box.getByRole("button")
      const save = page.getByRole("button", { name: "Save", exact: true })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("pick an option, and the form can be saved", async () => {
        await expect(box).toHaveText("")
        await expect(save).toBeDisabled()
        await dish.click()
        await page.getByRole("option", { name: "Bowl" }).click()
        await expect(box).toHaveText("Bowl")
        await expect(save).toBeEnabled()
      })

      await test.step("clear it, and the form has nothing to save", async () => {
        await expect(buttons).toHaveCount(2)
        await buttons.first().click()
        await expect(box).toHaveText("")
        await expect(save).toBeDisabled()
      })
    })
  }
)
