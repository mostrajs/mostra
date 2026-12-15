import { expect, test } from "@playwright/test"
import { saveDocument } from "../../utils/page/save-document"

// The FAQ has one document for the whole run, so no other file writes to it.
test.describe(
  "a singleton edited on its page",
  {
    annotation: [
      { type: "spec", description: "sub-singleton-areas" },
      { type: "spec", description: "sub-section-edit-mode, E17" },
    ],
  },
  () => {
    test("a question is saved after the title without a reload", async ({
      page,
    }) => {
      await page.goto("/app/cms/faq/faq/singleton")

      await test.step("save the title, which creates the document", async () => {
        await page.getByRole("textbox", { name: /^Title/ }).fill("Questions")

        expect(await saveDocument(page)).toEqual({ title: "Questions" })
        // The page has read the new document.
        await expect(
          page.getByRole("heading", { name: "Details" })
        ).toBeVisible()
      })

      await test.step("add a question and save it alone", async () => {
        await page.getByRole("button", { name: "Add block" }).click()
        await page
          .getByRole("textbox", { name: /^Text/ })
          .fill("Do you deliver?")

        expect(await saveDocument(page)).toEqual({
          questions: [
            {
              mostra_block_type: "tip",
              text: "Do you deliver?",
              block_type: null,
            },
          ],
          mostra_base_version: null,
        })
      })

      await test.step("a reload shows both, the question once", async () => {
        await page.reload()
        await expect(page.getByRole("textbox", { name: /^Title/ })).toHaveValue(
          "Questions"
        )
        await expect(page.getByText("Do you deliver?")).toHaveCount(1)
      })
    })
  }
)
