import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { refuseSaves } from "../../utils/page/refuse-saves"

test.describe(
  "the layout of a form",
  {
    annotation: { type: "spec", description: "sub-admin-ui" },
  },
  () => {
    test("a closed collapsible counts the errors of its fields", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "page", {
        title: "About us",
        seo_description: "Who we are",
      })
      const sharing = page.getByRole("button", { name: /^Sharing/ })
      const count = sharing.getByLabel("1 error")
      await page.goto(`/app/cms/page/page/${id}`)
      await refuseSaves(page, "og_image: This image is too small")

      await test.step("close the collapsible, and a refused save shows a count on it", async () => {
        await page.getByRole("textbox", { name: /^Title/ }).fill("About")
        await page.getByRole("tab", { name: "SEO" }).click()
        await sharing.click()
        await expect(sharing).toHaveAttribute("aria-expanded", "false")
        await page.getByRole("button", { name: "Save", exact: true }).click()
        await expect(count).toBeVisible()
      })

      await test.step("open it, and the error is under the field in place of the count", async () => {
        await sharing.click()
        await expect(page.getByText("This image is too small")).toBeVisible()
        await expect(count).toBeHidden()
      })
    })

    test("the fields of a row are side by side", async ({ page }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Shakshuka",
        notes: "Crack the eggs",
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)
      await page.getByRole("tab", { name: "Editorial" }).click()
      const layout = await page
        .getByRole("combobox", { name: /^Layout/ })
        .boundingBox()
      const status = await page
        .getByRole("combobox", { name: /^Editorial status/ })
        .boundingBox()

      expect(status!.y).toBe(layout!.y)
      expect(status!.x).toBeGreaterThan(layout!.x + layout!.width)
    })
  }
)
