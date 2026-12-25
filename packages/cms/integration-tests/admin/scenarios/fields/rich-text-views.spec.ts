import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the views of a rich text field",
  {
    annotation: { type: "spec", description: "sub-rich-text, 3a and 3i" },
  },
  () => {
    test("the full screen closes with Escape, keeps the text and gives the focus back", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Risotto",
        notes: "Warm the stock",
        status: "reviewed",
      })
      const body = page.getByRole("textbox", { name: /^Body/ })
      const fullScreen = page.getByRole("dialog", { name: "Body" })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("open the full screen and write a text", async () => {
        await page.getByRole("button", { name: "Open full screen" }).click()
        await expect(fullScreen).toBeVisible()
        await fullScreen.locator("[contenteditable]").click()
        await page.keyboard.type("Add the stock")
      })

      await test.step("press Escape, and the button of the full screen has the focus", async () => {
        await page.keyboard.press("Escape")
        await expect(fullScreen).toBeHidden()
        await expect(
          page.getByRole("button", { name: "Open full screen" })
        ).toBeFocused()
      })

      await test.step("save, and the text is saved", async () => {
        await expect(body).toHaveText("Add the stock")
        expect(await saveDocument(page)).toMatchObject({
          body: {
            root: {
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "text", text: "Add the stock" }],
                },
              ],
            },
          },
        })
      })
    })

    test("a text changed as Markdown is saved as rich text", async ({
      page,
    }) => {
      /**
       * A bug: the save sends the text from before the Markdown view. The view changes the document with
       * `HISTORY_MERGE_TAG`, and `OnChangePlugin` skips such a change unless `ignoreHistoryMergeTagChange` is
       * off, so the form never gets it. The fix removes this mark.
       */
      test.fail()

      const { id } = await createDocument(page.request, "post", {
        title: "Shakshuka",
        notes: "Crush the tomatoes",
        status: "reviewed",
      })
      const body = page.getByRole("textbox", { name: /^Body/ })
      const actions = page.getByRole("button", { name: "Actions", exact: true })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("write a text and open it as Markdown", async () => {
        await body.click()
        await page.keyboard.type("Crack the eggs")
        await actions.click()
        await page.getByRole("menuitem", { name: "Edit as Markdown" }).click()
        await expect(body).toHaveValue("Crack the eggs")
      })

      await test.step("change the Markdown and save, and rich text is sent", async () => {
        await body.fill("## Eggs\n\nCrack the **eggs**")

        expect(await saveDocument(page)).toMatchObject({
          body: {
            root: {
              children: [
                {
                  type: "heading",
                  tag: "h2",
                  children: [{ type: "text", text: "Eggs" }],
                },
                {
                  type: "paragraph",
                  children: [
                    { type: "text", text: "Crack the ", format: 0 },
                    { type: "text", text: "eggs", format: 1 },
                  ],
                },
              ],
            },
          },
        })
      })

      await test.step("go back to rich text, and it shows the formatting", async () => {
        await actions.click()
        await page.getByRole("menuitem", { name: "Edit as rich text" }).click()
        await expect(
          body.getByRole("heading", { name: "Eggs", level: 2 })
        ).toBeVisible()
        await expect(body.getByRole("strong")).toHaveText("eggs")
      })
    })
  }
)
