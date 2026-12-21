import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "what a save sends",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E17" },
  },
  () => {
    test("a second save without a reload sends only what changed since the first", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Risotto",
        notes: "Keep stirring",
        reading_time: 2,
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("change the title and save", async () => {
        await page
          .getByRole("textbox", { name: /^Title/ })
          .fill("Mushroom risotto")
        const body = await saveDocument(page)

        expect(body).toMatchObject({ title: "Mushroom risotto" })
        expect(body).not.toHaveProperty("reading_time")
        // The page has read the saved version.
        await expect(
          page.getByRole("heading", { name: "Mushroom risotto", level: 1 })
        ).toBeVisible()
      })

      await test.step("change the reading time in another scope and save", async () => {
        await page.getByRole("tab", { name: "Editorial" }).click()
        await page.getByRole("spinbutton", { name: /^Reading time/ }).fill("4")

        expect(await saveDocument(page)).toEqual({
          reading_time: 4,
          layout: "standard",
          status: "reviewed",
          mostra_base_version: expect.any(Number),
        })
      })

      await test.step("a reload shows both changes", async () => {
        await page.reload()
        await expect(page.getByRole("textbox", { name: /^Title/ })).toHaveValue(
          "Mushroom risotto"
        )
        await page.getByRole("tab", { name: "Editorial" }).click()
        await expect(
          page.getByRole("spinbutton", { name: /^Reading time/ })
        ).toHaveValue("4")
      })
    })

    test("a drawer saved without a change sends every field it shows", async ({
      page,
    }) => {
      await createDocument(page.request, "menu_link", {
        label: "Returns",
        url: "https://example.com/returns",
      })
      const drawer = page.getByRole("dialog")

      await test.step("open the row's drawer", async () => {
        await page.goto("/app/cms/site_settings")
        await page.getByRole("cell", { name: "Returns", exact: true }).click()
        await expect(
          drawer.getByRole("textbox", { name: /^Label/ })
        ).toHaveValue("Returns")
      })

      await test.step("save it as it is", async () => {
        expect(await saveDocument(page, drawer)).toEqual({
          label: "Returns",
          url: "https://example.com/returns",
          mostra_base_version: null,
        })
      })
    })
  }
)
