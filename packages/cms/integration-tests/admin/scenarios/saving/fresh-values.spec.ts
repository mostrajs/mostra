import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { updateDocument } from "../../utils/api/update-document"
import { saveDocument } from "../../utils/page/save-document"

// Back and Forward leave a form and open it again without a reload, so the browser still has its first read.
test.describe(
  "the values a form opens with",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E19" },
  },
  () => {
    test("a document's page opened again has what a colleague saved since", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Borscht",
        notes: "Grate the beetroot",
        status: "tested",
      })
      const title = page.getByRole("textbox", { name: /^Title/ })

      await test.step("open the document, then go back to the list", async () => {
        await page.goto("/app/cms/recipe")
        await page.getByRole("cell", { name: "Borscht", exact: true }).click()
        await expect(title).toHaveValue("Borscht")
        await page.goBack()
        await expect(title).toBeHidden()
      })

      await test.step("a colleague saves, and the page opens with the new title", async () => {
        await updateDocument(page.request, "recipe", id, {
          title: "White borscht",
          notes: "Grate the beetroot",
          mostra_base_version: 1,
        })
        await page.goForward()

        await expect(title).toHaveValue("White borscht")
      })

      await test.step("a save builds on the colleague's version", async () => {
        await title.fill("Red borscht")

        expect(await saveDocument(page)).toMatchObject({
          title: "Red borscht",
          mostra_base_version: 2,
        })
      })
    })

    test("a row's drawer opened again has what a colleague saved since", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "settings_link", {
        label: "Careers",
        url: "https://example.com/careers",
      })
      const drawer = page.getByRole("dialog")
      const url = drawer.getByRole("textbox", { name: /^URL/ })

      await test.step("open the row's drawer, then go back to the table", async () => {
        await page.goto("/app/cms/settings")
        await page.getByRole("cell", { name: "Careers", exact: true }).click()
        await expect(url).toHaveValue("https://example.com/careers")
        await page.goBack()
        await expect(drawer).toBeHidden()
      })

      await test.step("a colleague saves, and the drawer opens with the new address", async () => {
        await updateDocument(page.request, "settings_link", id, {
          label: "Careers",
          url: "https://example.com/jobs",
          mostra_base_version: null,
        })
        await page.goForward()

        await expect(url).toHaveValue("https://example.com/jobs")
      })
    })
  }
)
