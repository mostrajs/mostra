import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { refuseSaves } from "../../utils/page/refuse-saves"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a component of the host",
  {
    annotation: { type: "spec", description: "sub-admin-field-components" },
  },
  () => {
    test("a component of several fields gets the error of an item of a list", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "product_page", {
        product_id: "prod_chair",
        origin: "Poland",
        materials: ["Oak", "Linen"],
      })
      const materials = page.getByRole("textbox", {
        name: "Input of materials",
      })
      await page.goto(`/app/cms/product_page/product_page/${id}`)

      await test.step("change the list in the component, and it is saved", async () => {
        await expect(materials).toHaveValue("Oak,Linen")
        await materials.fill("Oak,Wool")

        expect(await saveDocument(page)).toMatchObject({
          materials: ["Oak", "Wool"],
        })
      })

      await test.step("the server refuses the second item, and the component shows why", async () => {
        await refuseSaves(page, "materials.1: This material is not allowed")
        await materials.fill("Oak,Ivory")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(
          page.getByText("materials: This material is not allowed")
        ).toBeVisible()
        await expect(materials).toHaveAttribute("aria-invalid", "true")
        await expect(
          page.getByRole("textbox", { name: "Input of origin" })
        ).toHaveAttribute("aria-invalid", "false")
      })
    })

    test("a component of one field gets the error of an item of a list, and the form shows it too", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Bread",
        notes: "Feed the starter",
        status: "reviewed",
        product_ids: ["prod_flour", "prod_salt"],
      })
      const products = page.locator('[name="document.product_ids"]')
      await page.goto(`/app/cms/post/post/${id}`)
      await refuseSaves(page, "product_ids.1: This product is gone")

      await test.step("change the list and save, and both errors show", async () => {
        await expect(products).toHaveValue("prod_flour,prod_salt")
        await products.fill("prod_flour,prod_yeast")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(
          page.getByText("product_ids: This product is gone", { exact: true })
        ).toBeVisible()
        await expect(
          page.getByText("This product is gone", { exact: true })
        ).toBeVisible()
      })
    })
  }
)
