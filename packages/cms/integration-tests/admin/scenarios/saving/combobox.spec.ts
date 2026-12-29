import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { DOCUMENT_PATH } from "../../utils/page/constants/document-path"
import { getComboboxBox } from "../../utils/page/get-combobox-box"
import { isSaveRequest } from "../../utils/page/is-save-request"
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

    test("a value the config no longer lists stops the save, and the field says why", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Ramen",
        notes: "Simmer the broth",
        status: "reviewed",
      })
      const field = page
        .getByRole("combobox", { name: "Audience" })
        .locator("xpath=ancestor::div[.//label][1]")
      const error = field.getByText(/^Invalid option/)
      let saveCount = 0

      page.on("request", (request) => {
        if (isSaveRequest(request)) {
          saveCount += 1
        }
      })
      // No route stores such a value, so the read of the document adds it.
      await page.route(
        ({ pathname }) => DOCUMENT_PATH.test(pathname),
        async (route) => {
          if (route.request().method() !== "GET") {
            return route.fallback()
          }

          const response = await route.fetch()
          const answer = await response.json()

          answer.document.keywords = ["retired"]
          if (answer.latest_version?.snapshot) {
            answer.latest_version.snapshot.keywords = ["retired"]
          }

          return route.fulfill({ response, json: answer })
        }
      )
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("pick another option and save, and the field shows the error", async () => {
        await page.getByRole("combobox", { name: "Audience" }).click()
        await page.getByRole("option", { name: "Beginners" }).click()
        await page.keyboard.press("Escape")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(error).toBeVisible()
        expect(saveCount).toBe(0)
      })
    })
  }
)
