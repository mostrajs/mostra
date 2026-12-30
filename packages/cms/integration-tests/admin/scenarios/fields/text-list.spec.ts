import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

/** A text wider than the field, which is in the page's narrow column. */
const LONG_TEXT = "People who cook for a whole village ".repeat(6).trim()

test.describe(
  "a list of texts",
  {
    annotation: { type: "spec", description: "sub-admin-ui" },
  },
  () => {
    test("one of two equal texts is removed, and the other one stays", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Kimchi",
        notes: "Salt the cabbage",
        status: "reviewed",
        audiences: ["Cooks", "Guests", "Cooks", "Hosts"],
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("remove the first one by its button, and the last text by Backspace", async () => {
        await page.getByRole("button", { name: "Remove Cooks" }).first().click()
        await page.getByRole("textbox", { name: /^Readers/ }).press("Backspace")

        expect(await saveDocument(page)).toMatchObject({
          audiences: ["Guests", "Cooks"],
        })
      })
    })

    test("a typed text is added once, and a long one stays inside the field", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Sauerkraut",
        notes: "Slice the cabbage",
        status: "reviewed",
      })
      const readers = page.getByRole("textbox", { name: /^Readers/ })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("type a text twice and a long one, and each is saved once", async () => {
        for (const text of ["Cooks", "Cooks", LONG_TEXT]) {
          await readers.fill(text)
          await readers.press("Enter")
        }

        const field = await readers.locator("xpath=..").boundingBox()
        const remove = await page
          .getByRole("button", { name: `Remove ${LONG_TEXT}` })
          .boundingBox()
        expect(remove!.x + remove!.width).toBeLessThanOrEqual(
          field!.x + field!.width
        )

        expect(await saveDocument(page)).toMatchObject({
          audiences: ["Cooks", LONG_TEXT],
        })
      })
    })
  }
)
