import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addStoredValues } from "../../utils/page/add-stored-values"
import { refuseSaves } from "../../utils/page/refuse-saves"

test.describe(
  "an error in a block",
  {
    annotation: { type: "spec", description: "sub-admin-ui" },
  },
  () => {
    test("an error on a block's field named message keeps the form open", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Tiramisu",
        notes: "Chill overnight",
        status: "reviewed",
        sections: [{ mostra_block_type: "card_grid", title: "Whip" }],
      })
      const blockTitle = page.locator('[name="document.sections.0.title"]')
      await page.goto(`/app/cms/post/post/${id}`)
      // No block of the test app has such a field, so the answer names it.
      await refuseSaves(page, "sections.0.message: Required")

      await test.step("change the block and save, and the server refuses it", async () => {
        await page.getByRole("button", { name: "Show fields" }).click()
        await blockTitle.fill("Whisk")
        await page.getByRole("button", { name: "Save", exact: true }).click()
        await expect(
          page.getByText("Could not save the document", { exact: true })
        ).toBeVisible()
      })

      await test.step("the form still shows the block with what was typed", async () => {
        await expect(blockTitle).toHaveValue("Whisk")
      })
    })

    test("a block of a type its area no longer takes says so, and can only be removed", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Cannoli",
        notes: "Fry the shells",
        status: "reviewed",
      })
      await addStoredValues(page, {
        sections: [
          { id: "thero_old", mostra_block_type: "hero", title: "Old hero" },
        ],
      })
      const note = page.getByText("This block type is no longer allowed here")
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("the card shows the note, and its fields cannot be opened", async () => {
        await expect(note).toBeVisible()
        await expect(
          page.getByRole("button", { name: "Show fields" })
        ).toBeDisabled()
      })

      await test.step("its menu removes it and moves nothing", async () => {
        // The menu's button has no name, so it is found as the last one beside the button that opens the card.
        await page
          .getByRole("button", { name: "Show fields" })
          .locator("xpath=..")
          .getByRole("button")
          .last()
          .click()
        await expect(
          page.getByRole("menuitem", { name: "Move down" })
        ).toBeHidden()
        await page.getByRole("menuitem", { name: "Remove" }).click()
        await expect(note).toBeHidden()
      })
    })
  }
)
