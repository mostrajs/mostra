import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addStoredValues } from "../../utils/page/add-stored-values"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a select",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E15" },
  },
  () => {
    test("Clear empties it, and is offered only while an option is picked", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Falafel",
        notes: "Soak overnight",
        status: "reviewed",
      })
      const status = page.getByRole("combobox", { name: /^Editorial status/ })
      const clear = page.getByRole("option", { name: "Clear" })
      await page.goto(`/app/cms/post/post/${id}`)
      await page.getByRole("tab", { name: "Editorial" }).click()

      await test.step("clear the picked option", async () => {
        await expect(status).toHaveText("Reviewed")
        await status.click()
        await clear.click()
        await expect(status).toHaveText("Select")
      })

      await test.step("the empty select offers its options alone", async () => {
        await status.click()
        await expect(
          page.getByRole("option", { name: "First draft" })
        ).toBeVisible()
        await expect(clear).toBeHidden()
      })

      await test.step("pick an option again", async () => {
        await page.getByRole("option", { name: "First draft" }).click()
        await expect(status).toHaveText("First draft")
      })
    })

    test("a select whose column cannot be empty has no Clear", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Hummus",
        notes: "Peel the chickpeas",
        status: "reviewed",
      })
      const layout = page.getByRole("combobox", { name: /^Layout/ })
      await page.goto(`/app/cms/post/post/${id}`)
      await page.getByRole("tab", { name: "Editorial" }).click()

      await expect(layout).toHaveText("Standard")
      await layout.click()
      await expect(page.getByRole("option", { name: "Wide" })).toBeVisible()
      await expect(page.getByRole("option", { name: "Clear" })).toBeHidden()
    })

    test("a value the config no longer lists shows as unknown until another one is picked", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Tahini",
        notes: "Toast the sesame",
        status: "reviewed",
      })
      const status = page.getByRole("combobox", { name: /^Editorial status/ })
      const unknown = page.getByRole("option", {
        name: "Unknown value: retired",
      })
      await addStoredValues(page, { status: "retired" })
      await page.goto(`/app/cms/post/post/${id}`)
      await page.getByRole("tab", { name: "Editorial" }).click()

      await test.step("the select shows the value it holds", async () => {
        await expect(status).toHaveText("Unknown value: retired")
      })

      await test.step("pick another option, and the unknown one is gone", async () => {
        await status.click()
        await expect(unknown).toBeVisible()
        await page.getByRole("option", { name: "First draft" }).click()
        await expect(status).toHaveText("First draft")
        await status.click()
        await expect(unknown).toBeHidden()
        await page.keyboard.press("Escape")

        expect(await saveDocument(page)).toMatchObject({ status: "draft" })
      })
    })
  }
)
