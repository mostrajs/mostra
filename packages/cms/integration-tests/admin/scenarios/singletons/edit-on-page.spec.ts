import { expect, test } from "@playwright/test"
import { addRequestGate } from "../../utils/page/add-request-gate"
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
      const question = page.getByRole("textbox", { name: /^Text/ })
      await page.getByRole("textbox", { name: /^Title/ }).fill("Questions")
      const openGate = await addRequestGate(page, "GET")

      await test.step("save the title, which creates the document", async () => {
        expect(await saveDocument(page)).toEqual({ title: "Questions" })
      })

      await test.step("add a question before the page reads the new document", async () => {
        await page.getByRole("button", { name: "Add block" }).click()
        await question.fill("Do you deliver?")
        openGate()
        // The page has read the new document.
        await expect(
          page.getByRole("heading", { name: "Details" })
        ).toBeVisible()
      })

      await test.step("the question is still there, and is saved alone", async () => {
        await expect(question).toHaveValue("Do you deliver?")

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

      await test.step("change the question and save it under its id", async () => {
        await question.fill("Do you deliver abroad?")

        expect(await saveDocument(page)).toEqual({
          questions: [
            {
              id: expect.any(String),
              mostra_block_type: "tip",
              text: "Do you deliver abroad?",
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
        await expect(page.getByText("Do you deliver abroad?")).toHaveCount(1)
      })
    })
  }
)
