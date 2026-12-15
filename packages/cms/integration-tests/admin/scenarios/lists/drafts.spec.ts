import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a list with drafts",
  {
    annotation: [
      { type: "spec", description: "sub-versions-and-drafts" },
      { type: "spec", description: "sub-section-edit-mode, E4 and E17" },
    ],
  },
  () => {
    test("a document is created, saved and published", async ({ page }) => {
      await test.step("create it from the fields it needs", async () => {
        await page.goto("/app/cms/recipe/tables/recipe/create")
        const modal = page.getByRole("dialog")

        await modal.getByRole("textbox", { name: /^Title/ }).fill("Goulash")
        await modal.getByRole("tab", { name: "Notes" }).click()
        await modal.getByRole("textbox", { name: /^Notes/ }).fill("Stew slowly")
        await modal.getByRole("tab", { name: "Kitchen" }).click()
        await modal
          .getByRole("textbox", { name: /^Kitchen status/ })
          .fill("Tested")

        expect(await saveDocument(page, modal, "Create")).toEqual({
          title: "Goulash",
          notes: "Stew slowly",
          status: "Tested",
        })
      })

      await test.step("change the title and save the draft", async () => {
        await expect(
          page.getByRole("heading", { name: "Goulash", level: 1 })
        ).toBeVisible()
        await page.getByRole("textbox", { name: /^Title/ }).fill("Beef goulash")

        expect(await saveDocument(page)).toMatchObject({
          title: "Beef goulash",
          slug: "goulash",
        })
      })

      await test.step("publish it", async () => {
        await page.getByRole("button", { name: "Publish", exact: true }).click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Publish", exact: true })
          .click()

        await expect(page.getByText("Document published")).toBeVisible()
        await expect(
          page.getByRole("button", { name: "Unpublish" })
        ).toBeVisible()
      })
    })

    test("a changed block is sent with its area and no field", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Pancakes",
        notes: "Rest the batter",
        status: "Tested",
        sections: [{ mostra_block_type: "step", heading: "Mix" }],
      })

      await test.step("open the block", async () => {
        await page.goto(`/app/cms/recipe/recipe/${id}`)
        await page.getByRole("button", { name: "Show fields" }).click()
      })

      await test.step("change its heading and save", async () => {
        await page.getByRole("textbox", { name: /^Heading/ }).fill("Whisk")

        expect(await saveDocument(page)).toEqual({
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "step",
              heading: "Whisk",
              tips: [],
            },
          ],
          mostra_base_version: expect.any(Number),
        })
      })
    })
  }
)
