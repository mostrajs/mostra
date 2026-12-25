import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a rich text field",
  {
    annotation: { type: "spec", description: "sub-rich-text" },
  },
  () => {
    test("bold text is saved, and shows after a reload", async ({ page }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Goulash",
        notes: "Brown the meat",
        status: "reviewed",
      })
      const body = page.getByRole("textbox", { name: /^Body/ })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("write a text, select it and make it bold", async () => {
        await body.click()
        await page.keyboard.type("Stir slowly")
        await page.keyboard.press("ControlOrMeta+A")
        await page.getByRole("button", { name: "Bold", exact: true }).click()
        await expect(body.getByRole("strong")).toHaveText("Stir slowly")
      })

      await test.step("save, and the document holds the bold text", async () => {
        expect(await saveDocument(page)).toMatchObject({
          body: {
            root: {
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "text", text: "Stir slowly", format: 1 }],
                },
              ],
            },
          },
        })
      })

      await test.step("load the page again, and the text is bold", async () => {
        await page.reload()
        await expect(body.getByRole("strong")).toHaveText("Stir slowly")
      })
    })

    test("a stored text that is only opened leaves nothing to save", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Ratatouille",
        notes: "Slice the courgettes",
        status: "reviewed",
        body: {
          root: {
            type: "root",
            children: [
              {
                type: "paragraph",
                children: [{ type: "text", text: "Bake it", format: 0 }],
              },
            ],
          },
        },
      })
      const body = page.getByRole("textbox", { name: /^Body/ })
      const save = page.getByRole("button", { name: "Save", exact: true })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("open the document, and the form has nothing to save", async () => {
        await expect(body).toHaveText("Bake it")
        await body.click()
        await expect(save).toBeDisabled()
      })

      await test.step("write in the text, and the form can be saved", async () => {
        await page.keyboard.type("Now ")
        await expect(save).toBeEnabled()
      })
    })

    test("a link is added with the keyboard shortcut and removed", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Focaccia",
        notes: "Proof the dough",
        status: "reviewed",
      })
      const body = page.getByRole("textbox", { name: /^Body/ })
      const link = body.getByRole("link", { name: "Our flour" })
      const url = page.getByRole("textbox", { name: "URL" })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("select a text, press Cmd+K or Ctrl+K and apply an address", async () => {
        await body.click()
        await page.keyboard.type("Our flour")
        await page.keyboard.press("ControlOrMeta+A")
        await page.keyboard.press("ControlOrMeta+K")
        await url.fill("https://example.com/flour")
        await page.getByRole("button", { name: "Apply", exact: true }).click()
        await expect(link).toHaveAttribute("href", "https://example.com/flour")
      })

      await test.step("save, and the document holds the link", async () => {
        expect(await saveDocument(page)).toMatchObject({
          body: {
            root: {
              children: [
                {
                  type: "paragraph",
                  children: [
                    {
                      type: "link",
                      url: "https://example.com/flour",
                      children: [{ type: "text", text: "Our flour" }],
                    },
                  ],
                },
              ],
            },
          },
        })
      })

      await test.step("remove the link, and its text is saved without it", async () => {
        await body.click()
        await page.keyboard.press("ControlOrMeta+A")
        await page.keyboard.press("ControlOrMeta+K")
        await expect(url).toHaveValue("https://example.com/flour")
        await page.getByRole("button", { name: "Remove link" }).click()
        await expect(link).toBeHidden()

        expect(await saveDocument(page)).toMatchObject({
          body: {
            root: {
              children: [
                {
                  type: "paragraph",
                  children: [{ type: "text", text: "Our flour" }],
                },
              ],
            },
          },
        })
      })
    })
  }
)
