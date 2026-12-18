import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { VALIDATE_PATH } from "../../utils/page/constants/document-path"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the check as the editor types",
  {
    annotation: { type: "spec", description: "sub-collections-and-documents" },
  },
  () => {
    test("a check that fails takes the earlier errors away, and the save goes through", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Risotto",
        notes: "Keep stirring",
        status: "tested",
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      const error = page.getByText("Use at least 3 characters")
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("type a title too short, and the server's error shows", async () => {
        await title.fill("Ri")
        await expect(error).toBeVisible()
      })

      await test.step("type a right title while the check fails, and the error goes", async () => {
        await page.route(
          ({ pathname }) => VALIDATE_PATH.test(pathname),
          (route) =>
            route.fulfill({ status: 500, json: { message: "Server down" } })
        )
        const failed = page.waitForResponse(
          (answer) =>
            VALIDATE_PATH.test(new URL(answer.url()).pathname) &&
            answer.status() === 500
        )

        await title.fill("Rice")
        await failed
        await expect(error).toBeHidden()
      })

      await test.step("save, and the server takes the title", async () => {
        expect(await saveDocument(page)).toMatchObject({ title: "Rice" })
      })
    })
  }
)
