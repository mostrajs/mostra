import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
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

    test("a component that is still imported shows the values of its fields until it is there", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "product_page", {
        product_id: "prod_chair",
        origin: "Poland",
        materials: ["Oak", "Linen"],
      })
      const openGate = await addRequestGate(page, "GET", /test-field-inputs/)
      const loading = page.getByText("Loading", { exact: true })
      const origin = page.getByRole("textbox", { name: "Origin" })
      await page.goto(`/app/cms/product_page/product_page/${id}`)

      await test.step("each field shows its value and cannot be edited", async () => {
        // The form imports the component that throws too, so its text goes first.
        await expect(
          page.getByText("Could not show this part of the form")
        ).toBeVisible()
        await expect(loading).toHaveCount(1)
        await expect(origin).toHaveValue("Poland")
        await expect(origin).toBeDisabled()
      })

      await test.step("the import ends, and the component takes their place", async () => {
        openGate()
        await expect(
          page.getByRole("textbox", { name: "Input of origin" })
        ).toHaveValue("Poland")
        await expect(loading).toBeHidden()
      })
    })

    test("a component that is missing or fails shows the values of its fields and their errors", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "product_page", {
        product_id: "prod_chair",
        origin: "Poland",
        weight: 4200,
        finish: "matte",
        durability: 4,
        comfort: 5,
      })
      const weight = page.getByRole("textbox", { name: "Weight in grams" })
      const durability = page.getByRole("textbox", { name: "Durability" })
      await page.goto(`/app/cms/product_page/product_page/${id}`)

      await test.step("each field shows its value and cannot be edited, with the reason", async () => {
        await expect(
          page.getByText(
            'Unavailable: no component named "test-missing-inputs" is registered'
          )
        ).toBeVisible()
        await expect(
          page.getByText("Could not show this part of the form")
        ).toBeVisible()
        await expect(weight).toHaveValue("4200")
        await expect(weight).toBeDisabled()
        await expect(durability).toHaveValue("4")
        await expect(durability).toBeDisabled()
      })

      await test.step("the server refuses two of the fields, and each one shows why", async () => {
        await refuseSaves(
          page,
          "weight: This weight is too high\ndurability: This score needs a review"
        )
        await page
          .getByRole("textbox", { name: "Input of origin" })
          .fill("Spain")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(page.getByText("This weight is too high")).toBeVisible()
        await expect(weight).toHaveAttribute("aria-invalid", "true")
        await expect(page.getByText("This score needs a review")).toBeVisible()
        await expect(durability).toHaveAttribute("aria-invalid", "true")
      })
    })
  }
)
