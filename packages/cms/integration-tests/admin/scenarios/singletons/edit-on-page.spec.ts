import { expect, test } from "@playwright/test"
import { getSingletonDocument } from "../../utils/api/get-singleton-document"
import { addEmptyList } from "../../utils/page/add-empty-list"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { clickSectionEdit } from "../../utils/page/click-section-edit"
import { getSectionCard } from "../../utils/page/get-section-card"
import { saveDocument } from "../../utils/page/save-document"

// The footer has one document for the whole run, so no other file writes to it.
test.describe(
  "a singleton edited on its page",
  {
    annotation: [
      { type: "spec", description: "sub-singleton-areas" },
      { type: "spec", description: "sub-section-edit-mode, E5, E17 and E19" },
    ],
  },
  () => {
    test("a column is saved after the title without a reload, and the cards show both", async ({
      page,
    }) => {
      const footerCard = getSectionCard(page, "Footer")
      const columnsCard = getSectionCard(page, "Columns")
      const column = page.locator('[name="document.columns.0.title"]')

      await test.step("each section has a card, incomplete without its title or its column", async () => {
        await page.goto("/app/cms/footer")
        await expect(footerCard.getByText("Incomplete")).toBeVisible()
        await expect(columnsCard.getByText("Incomplete")).toBeVisible()
        await expect(columnsCard.getByText("—", { exact: true })).toBeVisible()
      })

      await test.step("Edit of a card opens the singleton's page, with every section", async () => {
        await clickSectionEdit(page, "Columns")
        await expect(page).toHaveURL(/\/app\/cms\/footer\/footer\/singleton$/)
        await expect(
          page.getByRole("button", { name: "Add block" })
        ).toBeVisible()
      })

      await page.getByRole("textbox", { name: /^Title/ }).fill("Contact")
      const openGate = await addRequestGate(page, "GET")

      await test.step("save the title, which creates the document", async () => {
        expect(await saveDocument(page)).toEqual({ title: "Contact" })
      })

      await test.step("add a column before the page reads the new document", async () => {
        await page.getByRole("button", { name: "Add block" }).click()
        await column.fill("Do you deliver?")
        openGate()
        // The page has read the new document.
        await expect(
          page.getByRole("heading", { name: "Details" })
        ).toBeVisible()
      })

      await test.step("the column is still there, and is saved alone", async () => {
        await expect(column).toHaveValue("Do you deliver?")

        expect(await saveDocument(page)).toEqual({
          columns: [
            {
              mostra_block_type: "card",
              title: "Do you deliver?",
              block_type: null,
            },
          ],
          mostra_base_version: null,
        })
      })

      await test.step("change the column and save it under its id", async () => {
        await column.fill("Do you deliver abroad?")

        expect(await saveDocument(page)).toEqual({
          columns: [
            {
              id: expect.any(String),
              mostra_block_type: "card",
              title: "Do you deliver abroad?",
              block_type: null,
            },
          ],
          mostra_base_version: null,
        })
      })

      await test.step("a reload shows both, the column once", async () => {
        await page.reload()
        await expect(page.getByRole("textbox", { name: /^Title/ })).toHaveValue(
          "Contact"
        )
        await expect(page.getByText("Do you deliver abroad?")).toHaveCount(1)
      })

      await test.step("the cards show the title and the number of columns, and are complete", async () => {
        await page.goto("/app/cms/footer")
        await expect(
          footerCard.getByText("Contact", { exact: true })
        ).toBeVisible()
        await expect(
          columnsCard.getByText("1 block", { exact: true })
        ).toBeVisible()
        await expect(page.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a first save after a colleague's is refused, and Reload opens the colleague's document", async ({
      page,
    }) => {
      const stored = await getSingletonDocument(page.request, "footer")
      const showList = await addEmptyList(page, "footer")
      const title = page.getByRole("textbox", { name: /^Title/ })
      const reload = page.getByRole("button", { name: "Reload" })

      await test.step("type a title before any document is there", async () => {
        await page.goto("/app/cms/footer/footer/singleton")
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
