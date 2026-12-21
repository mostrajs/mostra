import { expect, type Request, test } from "@playwright/test"
import { pushSaves } from "../../utils/page/push-saves"
import { saveDocument } from "../../utils/page/save-document"

// A link's label is required at every save and has the default "Learn more".
test.describe(
  "a new document of a list with a default",
  {
    annotation: { type: "spec", description: "sub-default-values, V1 and V2" },
  },
  () => {
    test("the form starts with the default, and creates the document with it", async ({
      page,
    }) => {
      const modal = page.getByRole("dialog")
      await page.goto("/app/cms/site_settings/tables/menu_link/create")

      await test.step("the required field has its default, and no other field is there", async () => {
        await expect(
          modal.getByRole("textbox", { name: /^Label/ })
        ).toHaveValue("Learn more")
        await expect(modal.getByRole("textbox")).toHaveCount(1)
      })

      await test.step("create the document as it is", async () => {
        expect(await saveDocument(page, modal, "Create")).toEqual({
          label: "Learn more",
        })
      })

      await test.step("the modal closes over the table with the new row", async () => {
        await expect(modal).toBeHidden()
        await expect(
          page.getByRole("cell", { name: "Learn more", exact: true })
        ).toBeVisible()
      })
    })

    test("a required default the editor emptied blocks the create", async ({
      page,
    }) => {
      const saves: Request[] = []
      const modal = page.getByRole("dialog")
      await page.goto("/app/cms/site_settings/tables/menu_link/create")
      pushSaves(page, saves)

      await test.step("empty the field and create", async () => {
        await modal.getByRole("textbox", { name: /^Label/ }).fill("")
        await modal.getByRole("button", { name: "Create", exact: true }).click()
      })

      await test.step("the field shows the error, and nothing is sent", async () => {
        await expect(modal.getByText("Required", { exact: true })).toBeVisible()
        expect(saves).toHaveLength(0)
      })
    })
  }
)
