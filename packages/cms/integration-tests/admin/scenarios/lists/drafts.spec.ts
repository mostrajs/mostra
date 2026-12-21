import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { publishDocument } from "../../utils/api/publish-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { ACTION_PATH } from "../../utils/page/constants/document-path"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a list with drafts",
  {
    annotation: [
      { type: "spec", description: "sub-versions-and-drafts" },
      { type: "spec", description: "sub-section-edit-mode, E4, E17 and E20" },
    ],
  },
  () => {
    test("a document is created, saved and published", async ({ page }) => {
      await test.step("create it from the fields it needs", async () => {
        await page.goto("/app/cms/post/tables/post/create")
        const modal = page.getByRole("dialog")

        await modal.getByRole("textbox", { name: /^Title/ }).fill("Goulash")
        await modal.getByRole("tab", { name: "Notes" }).click()
        await modal.getByRole("textbox", { name: /^Notes/ }).fill("Stew slowly")
        await modal.getByRole("tab", { name: "Editorial" }).click()
        await modal.getByRole("combobox", { name: /^Editorial status/ }).click()
        await page.getByRole("option", { name: "Reviewed" }).click()

        expect(await saveDocument(page, modal, "Create")).toEqual({
          title: "Goulash",
          notes: "Stew slowly",
          status: "reviewed",
        })
      })

      await test.step("change the title and save the draft", async () => {
        await expect(
          page.getByRole("heading", { name: "Goulash", level: 1 })
        ).toBeVisible()
        await page.getByRole("textbox", { name: /^Title/ }).fill("Beef goulash")

        const body = await saveDocument(page)

        expect(body).toMatchObject({ title: "Beef goulash" })
        // The slug did not change, and it is checked and sent apart from its section.
        expect(body).not.toHaveProperty("slug")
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
      const { id } = await createDocument(page.request, "post", {
        title: "Pancakes",
        notes: "Rest the batter",
        status: "reviewed",
        sections: [{ mostra_block_type: "card_grid", title: "Mix" }],
      })

      await test.step("open the block", async () => {
        await page.goto(`/app/cms/post/post/${id}`)
        await page.getByRole("button", { name: "Show fields" }).click()
      })

      await test.step("change its title and save", async () => {
        await page.locator('[name="document.sections.0.title"]').fill("Whisk")

        expect(await saveDocument(page)).toEqual({
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "card_grid",
              title: "Whisk",
              items: [],
            },
          ],
          mostra_base_version: expect.any(Number),
        })
      })
    })

    test("a publish keeps the form open, and the next draft builds on it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Lasagna",
        notes: "Rest before serving",
        status: "reviewed",
      })
      await publishDocument(page.request, "post", id, 1)
      const editorialTab = page.getByRole("tab", { name: "Editorial" })
      const cardGridTitle = page.locator('[name="document.sections.0.title"]')
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("add a block in a draft of the published document", async () => {
        await editorialTab.click()
        await page.getByRole("button", { name: "Add block" }).click()
        await page.getByRole("menuitem", { name: "Card grid" }).click()
        await cardGridTitle.fill("Layer")

        expect(await saveDocument(page, page, "Save draft")).toMatchObject({
          sections: [{ mostra_block_type: "card_grid", title: "Layer" }],
          mostra_base_version: 2,
        })
      })

      await test.step("publish the draft", async () => {
        const publish = page.getByRole("button", { name: "Publish changes" })

        const openGate = await addRequestGate(page, "POST", ACTION_PATH)

        await publish.click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Publish", exact: true })
          .click()
        // The form and the other actions are locked until the answer comes.
        await expect(cardGridTitle).toBeDisabled()
        await expect(
          page.getByRole("button", { name: "Unpublish" })
        ).toBeDisabled()
        openGate()
        // The page has read the published version.
        await expect(publish).toBeHidden()
      })

      await test.step("the tab and the block are still open", async () => {
        await expect(editorialTab).toHaveAttribute("aria-selected", "true")
        await expect(cardGridTitle).toHaveValue("Layer")
      })

      await test.step("change the block and save it under the id the publish gave it", async () => {
        await cardGridTitle.fill("Bake")

        expect(await saveDocument(page, page, "Save draft")).toEqual({
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "card_grid",
              title: "Bake",
              items: [],
            },
          ],
          mostra_base_version: 4,
        })
      })
    })

    test("a published document is unpublished only once its changes are saved", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Paella",
        notes: "Do not stir",
        status: "reviewed",
      })
      await publishDocument(page.request, "post", id, 1)
      const unpublish = page.getByRole("button", { name: "Unpublish" })
      const saveFirst = page.getByText("Save your changes first")
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("change the title, and the unpublish waits", async () => {
        await expect(unpublish).toBeEnabled()
        await page
          .getByRole("textbox", { name: /^Title/ })
          .fill("Seafood paella")

        await expect(unpublish).toBeDisabled()
        await expect(saveFirst).toBeVisible()
      })

      await test.step("save the draft, and the unpublish is there again", async () => {
        expect(await saveDocument(page, page, "Save draft")).toMatchObject({
          title: "Seafood paella",
        })

        await expect(unpublish).toBeEnabled()
        await expect(saveFirst).toBeHidden()
      })
    })
  }
)
