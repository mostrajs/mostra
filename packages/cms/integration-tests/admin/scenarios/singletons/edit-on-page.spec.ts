import { expect, test } from "@playwright/test"
import { getSingletonDocument } from "../../utils/api/get-singleton-document"
import { addEmptyList } from "../../utils/page/add-empty-list"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { clickSectionEdit } from "../../utils/page/click-section-edit"
import { getSectionCard } from "../../utils/page/get-section-card"
import { saveDocument } from "../../utils/page/save-document"

// The FAQ has one document for the whole run, so no other file writes to it.
test.describe(
  "a singleton edited on its page",
  {
    annotation: [
      { type: "spec", description: "sub-singleton-areas" },
      { type: "spec", description: "sub-section-edit-mode, E5, E17 and E19" },
    ],
  },
  () => {
    test("a question is saved after the title without a reload, and the cards show both", async ({
      page,
    }) => {
      const faqCard = getSectionCard(page, "FAQ")
      const questionsCard = getSectionCard(page, "Questions")
      const question = page.getByRole("textbox", { name: /^Text/ })

      await test.step("each section has a card, incomplete without its title or its question", async () => {
        await page.goto("/app/cms/faq")
        await expect(faqCard.getByText("Incomplete")).toBeVisible()
        await expect(questionsCard.getByText("Incomplete")).toBeVisible()
        await expect(
          questionsCard.getByText("—", { exact: true })
        ).toBeVisible()
      })

      await test.step("Edit of a card opens the singleton's page, with every section", async () => {
        await clickSectionEdit(page, "Questions")
        await expect(page).toHaveURL(/\/app\/cms\/faq\/faq\/singleton$/)
        await expect(
          page.getByRole("button", { name: "Add block" })
        ).toBeVisible()
      })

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

      await test.step("the cards show the title and the number of questions, and are complete", async () => {
        await page.goto("/app/cms/faq")
        await expect(
          faqCard.getByText("Questions", { exact: true })
        ).toBeVisible()
        await expect(
          questionsCard.getByText("1 block", { exact: true })
        ).toBeVisible()
        await expect(page.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a first save after a colleague's is refused, and Reload opens the colleague's document", async ({
      page,
    }) => {
      const stored = await getSingletonDocument(page.request, "faq")
      const showList = await addEmptyList(page, "faq")
      const title = page.getByRole("textbox", { name: /^Title/ })
      const reload = page.getByRole("button", { name: "Reload" })

      await test.step("type a title before any document is there", async () => {
        await page.goto("/app/cms/faq/faq/singleton")
        await expect(title).toHaveValue("")
        await title.fill("Help")
      })

      await test.step("the save is refused, and keeps what was typed", async () => {
        showList()
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(reload).toBeVisible()
        await expect(title).toHaveValue("Help")
      })

      await test.step("Reload opens the colleague's document", async () => {
        await reload.click()

        await expect(title).toHaveValue(String(stored.title))
        await expect(reload).toBeHidden()
      })
    })
  }
)
