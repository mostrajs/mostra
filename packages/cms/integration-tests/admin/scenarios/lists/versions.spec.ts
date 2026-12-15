import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { publishDocument } from "../../utils/api/publish-document"
import { updateDocument } from "../../utils/api/update-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the versions of a document",
  {
    annotation: [
      { type: "spec", description: "sub-versions-and-drafts" },
      { type: "spec", description: "sub-section-edit-mode, E17" },
    ],
  },
  () => {
    test("a save after a colleague's is refused, and Reload opens the colleague's version", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Paella",
        notes: "Do not stir",
        status: "tested",
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      const reload = page.getByRole("button", { name: "Reload" })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await title.fill("Seafood paella")
      const openGate = await addRequestGate(page, "GET")

      await test.step("save, and a colleague saves before the page reads the document again", async () => {
        expect(await saveDocument(page)).toMatchObject({
          title: "Seafood paella",
          mostra_base_version: 1,
        })
        await updateDocument(page.request, "recipe", id, {
          title: "Colleague's paella",
          notes: "Do not stir",
          mostra_base_version: 2,
        })
        openGate()
        await expect(
          page.getByRole("heading", { name: "Colleague's paella", level: 1 })
        ).toBeVisible()
      })

      await test.step("the next save is refused, and keeps what was typed", async () => {
        await title.fill("My paella")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(page.getByText(/^Version 3 was saved/)).toBeVisible()
        await expect(title).toHaveValue("My paella")
      })

      await test.step("Reload opens the colleague's version", async () => {
        await reload.click()

        await expect(title).toHaveValue("Colleague's paella")
        await expect(reload).toBeHidden()
      })

      await test.step("the next save builds on it", async () => {
        await title.fill("Our paella")

        expect(await saveDocument(page)).toMatchObject({
          title: "Our paella",
          mostra_base_version: 3,
        })
      })
    })

    test("a restored version opens in the form", async ({ page }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Gazpacho",
        notes: "Chill it",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        title: "Hot gazpacho",
        notes: "Chill it",
        mostra_base_version: 1,
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await expect(title).toHaveValue("Hot gazpacho")

      await test.step("restore the first version", async () => {
        await page.getByRole("button", { name: /^Version 1: Saved/ }).click()
        await page.getByRole("button", { name: "Restore this version" }).click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Restore this version" })
          .click()
      })

      await test.step("the form has its values, and saves them as a new version", async () => {
        await expect(title).toHaveValue("Gazpacho")
        await title.fill("Cold gazpacho")

        expect(await saveDocument(page)).toMatchObject({
          title: "Cold gazpacho",
          mostra_base_version: 3,
        })
      })
    })

    test("discarded changes leave the published version in the form", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Tiramisu",
        notes: "Use cold coffee",
        status: "tested",
      })
      await publishDocument(page.request, "recipe", id, 1)
      await updateDocument(page.request, "recipe", id, {
        title: "Matcha tiramisu",
        notes: "Use cold coffee",
        mostra_base_version: 2,
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await expect(title).toHaveValue("Matcha tiramisu")

      await test.step("discard the draft", async () => {
        // The menu's button has no name, so it is found as the last one beside the page's heading.
        await page
          .getByRole("heading", { level: 1 })
          .locator("xpath=ancestor::div[.//button][1]")
          .getByRole("button")
          .last()
          .click()
        await page.getByRole("menuitem", { name: "Discard changes" }).click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Discard changes" })
          .click()
      })

      await test.step("the form has the published values, and saves from their version", async () => {
        await expect(title).toHaveValue("Tiramisu")
        await title.fill("Classic tiramisu")

        expect(await saveDocument(page, page, "Save draft")).toMatchObject({
          title: "Classic tiramisu",
          mostra_base_version: 2,
        })
      })
    })

    test("a save after an unpublish builds on its version", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Ratatouille",
        notes: "Slice thinly",
        status: "tested",
      })
      await publishDocument(page.request, "recipe", id, 1)
      const unpublish = page.getByRole("button", {
        name: "Unpublish",
        exact: true,
      })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("unpublish the document", async () => {
        await unpublish.click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Unpublish" })
          .click()
        // The page has read the draft.
        await expect(unpublish).toBeHidden()
      })

      await test.step("change the title and save", async () => {
        await page
          .getByRole("textbox", { name: /^Title/ })
          .fill("Baked ratatouille")

        expect(await saveDocument(page)).toMatchObject({
          title: "Baked ratatouille",
          mostra_base_version: 3,
        })
      })
    })
  }
)
