import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addStoredValues } from "../../utils/page/add-stored-values"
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
      await addStoredValues(page, { keywords: ["retired"] })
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

    test("a search that fails leaves the combobox working, and the next one finds an option", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "product_page", {
        product_id: "prod_chair",
      })
      const product = page.getByRole("combobox", { name: "Product" })
      const failure = page.getByText("Could not load the options")
      // The test app has no products, so the answers to the reads of the options are the test's own.
      await page.route(
        ({ pathname }) => pathname === "/admin/products",
        (route) => {
          const search = new URL(route.request().url()).searchParams.get("q")

          return search === "broken"
            ? route.fulfill({ status: 500, json: { message: "Failed" } })
            : route.fulfill({
                json: {
                  products: [
                    { id: "prod_chair", title: "Chair" },
                    { id: "prod_table", title: "Table" },
                  ],
                  count: 2,
                  offset: 0,
                  limit: 10,
                },
              })
        }
      )
      await page.goto(`/app/cms/product_page/product_page/${id}`)

      await test.step("search, and the field says that it failed and still takes text", async () => {
        await product.click()
        await product.fill("broken")
        await expect(failure).toBeVisible()
        await expect(product).toBeEnabled()
        await expect(product).toHaveValue("broken")
      })

      await test.step("search again, pick an option and save", async () => {
        await product.fill("table")
        await page.getByRole("option", { name: "Table" }).click()
        await expect(failure).toBeHidden()

        expect(await saveDocument(page)).toMatchObject({
          product_id: "prod_table",
        })
      })
    })

    test("a combobox whose options never load is disabled and shows what it holds", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "product_page", {
        product_id: "prod_chair",
      })
      await page.route(
        ({ pathname }) => pathname === "/admin/products",
        (route) => route.fulfill({ status: 500, json: { message: "Failed" } })
      )
      await page.goto(`/app/cms/product_page/product_page/${id}`)

      await expect(page.getByText("Could not load the options")).toBeVisible()
      await expect(
        page.getByRole("combobox", { name: "Product" })
      ).toBeDisabled()
      await expect(getComboboxBox(page, "Product")).toHaveText("prod_chair")
    })
  }
)
