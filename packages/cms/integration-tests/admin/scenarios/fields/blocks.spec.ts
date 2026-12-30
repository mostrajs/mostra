import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addEmptyArea } from "../../utils/page/add-empty-area"

test.describe(
  "an area of blocks",
  {
    annotation: { type: "spec", description: "sub-admin-ui" },
  },
  () => {
    test("an area that allows no block types has its button disabled", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Consomme",
        notes: "Clear the stock",
        status: "reviewed",
      })
      const addBlock = page.getByRole("button", { name: "Add block" })

      await test.step("the area allows block types, and the button works", async () => {
        await page.goto(`/app/cms/post/post/${id}`)
        await expect(addBlock).toBeEnabled()
      })

      await test.step("the area allows none, and the button is disabled", async () => {
        await addEmptyArea(page, "post", "sections")
        await page.reload()
        await expect(addBlock).toBeDisabled()
      })
    })
  }
)
