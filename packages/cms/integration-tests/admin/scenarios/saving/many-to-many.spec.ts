import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a relationship of several documents",
  {
    annotation: { type: "spec", description: "sub-relations, Phase 3" },
  },
  () => {
    test("ids typed in a relationship of several documents are saved as a list, and removing them all clears it", async ({
      page,
    }) => {
      const spicy = await createDocument(page.request, "post_tag", {
        name: "Spicy",
        description: "Hot with chili",
      })
      const sour = await createDocument(page.request, "post_tag", {
        name: "Sour",
        description: "Sharp with vinegar",
      })
      const { id } = await createDocument(page.request, "post", {
        title: "Kimchi stew",
        notes: "Simmer the kimchi",
        status: "reviewed",
      })
      const tags = page.getByRole("textbox", { name: "Tags" })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("type the ids of two tags and save", async () => {
        await tags.fill(spicy.id)
        await tags.press("Enter")
        await tags.fill(sour.id)
        await tags.press("Enter")

        expect(await saveDocument(page)).toMatchObject({
          tag_ids: [spicy.id, sour.id],
        })
      })

      await test.step("reload, and the field shows both tags' ids", async () => {
        await page.reload()

        await expect(page.getByText(spicy.id)).toBeVisible()
        await expect(page.getByText(sour.id)).toBeVisible()
      })

      await test.step("remove both, and the save sends the emptied field as null", async () => {
        await tags.press("Backspace")
        await tags.press("Backspace")

        expect(await saveDocument(page)).toMatchObject({ tag_ids: null })
      })

      await test.step("reload, and the field holds no tag", async () => {
        await page.reload()

        await expect(tags).toBeVisible()
        await expect(page.getByText(spicy.id)).toHaveCount(0)
        await expect(page.getByText(sour.id)).toHaveCount(0)
      })
    })
  }
)
