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
      const { id } = await createDocument(page.request, "post", {
        title: "Bibimbap",
        notes: "Season the vegetables",
        status: "reviewed",
      })
      const topic = page.getByRole("combobox", { name: "Topic" })
      const box = getComboboxBox(page, "Topic")
      const buttons = box.getByRole("button")
      const news = page.getByRole("option", { name: "News" })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("pick an option in the empty field and save", async () => {
        await expect(box).toHaveText("")
        await topic.click()
        await news.click()
        await expect(box).toHaveText("News")

        expect(await saveDocument(page)).toMatchObject({ cover: "news" })
      })

      await test.step("clear it, and the field is empty and is saved empty", async () => {
        await expect(buttons).toHaveCount(2)
        await buttons.first().click()
        await expect(buttons).toHaveCount(1)
        await expect(box).toHaveText("")

        expect(await saveDocument(page)).toMatchObject({ cover: null })
      })

      await test.step("pick the same option again and save", async () => {
        await topic.click()
        await news.click()
        await expect(box).toHaveText("News")

        expect(await saveDocument(page)).toMatchObject({ cover: "news" })
      })
    })

    test("a value picked in an empty combobox and cleared again leaves nothing to save", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Japchae",
        notes: "Soak the noodles",
        status: "reviewed",
      })
      const topic = page.getByRole("combobox", { name: "Topic" })
      const box = getComboboxBox(page, "Topic")
      const buttons = box.getByRole("button")
      const save = page.getByRole("button", { name: "Save", exact: true })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("pick an option, and the form can be saved", async () => {
        await expect(box).toHaveText("")
        await expect(save).toBeDisabled()
        await topic.click()
        await page.getByRole("option", { name: "News" }).click()
        await expect(box).toHaveText("News")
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
