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
        await page.goto("/app/cms/recipe/tables/recipe/create")
        const modal = page.getByRole("dialog")

        await modal.getByRole("textbox", { name: /^Title/ }).fill("Goulash")
        await modal.getByRole("tab", { name: "Notes" }).click()
        await modal.getByRole("textbox", { name: /^Notes/ }).fill("Stew slowly")
        await modal.getByRole("tab", { name: "Kitchen" }).click()
        await modal.getByRole("combobox", { name: /^Kitchen status/ }).click()
        await page.getByRole("option", { name: "Tested" }).click()

        expect(await saveDocument(page, modal, "Create")).toEqual({
          title: "Goulash",
          notes: "Stew slowly",
          status: "tested",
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
      const { id } = await createDocument(page.request, "recipe", {
        title: "Pancakes",
        notes: "Rest the batter",
        status: "tested",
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

    test("a publish keeps the form open, and the next draft builds on it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Lasagna",
        notes: "Rest before serving",
        status: "tested",
      })
      await publishDocument(page.request, "recipe", id, 1)
      const kitchenTab = page.getByRole("tab", { name: "Kitchen" })
      const heading = page.getByRole("textbox", { name: /^Heading/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("add a block in a draft of the published document", async () => {
        await kitchenTab.click()
        await page.getByRole("button", { name: "Add block" }).click()
        await page.getByRole("menuitem", { name: "Step" }).click()
        await heading.fill("Layer")

        expect(await saveDocument(page, page, "Save draft")).toMatchObject({
          sections: [{ mostra_block_type: "step", heading: "Layer" }],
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
        await expect(heading).toBeDisabled()
        await expect(
          page.getByRole("button", { name: "Unpublish" })
        ).toBeDisabled()
        openGate()
        // The page has read the published version.
        await expect(publish).toBeHidden()
      })

      await test.step("the tab and the block are still open", async () => {
        await expect(kitchenTab).toHaveAttribute("aria-selected", "true")
        await expect(heading).toHaveValue("Layer")
      })

      await test.step("change the block and save it under the id the publish gave it", async () => {
        await heading.fill("Bake")

        expect(await saveDocument(page, page, "Save draft")).toEqual({
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "step",
              heading: "Bake",
              tips: [],
            },
          ],
          mostra_base_version: 4,
        })
      })
    })

    test("a published document is unpublished only once its changes are saved", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Paella",
        notes: "Do not stir",
        status: "tested",
      })
      await publishDocument(page.request, "recipe", id, 1)
      const unpublish = page.getByRole("button", { name: "Unpublish" })
      const saveFirst = page.getByText("Save your changes first")
      await page.goto(`/app/cms/recipe/recipe/${id}`)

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
