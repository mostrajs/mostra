import { expect, type Request, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { pushSaves } from "../../utils/page/push-saves"
import { saveDocument } from "../../utils/page/save-document"
import { updateDocument } from "../../utils/api/update-document"

// The recipe's tabs: Basics and Notes share their section's scope, and Kitchen has `validationScope`.
test.describe(
  "validation scopes",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E3 and E15",
    },
  },
  () => {
    test("a tab without validationScope blocks a save of another tab, and counts its errors", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Bread",
        notes: "Knead",
        status: "tested",
      })
      const saves: Request[] = []
      const notesTab = page.getByRole("tab", { name: /^Notes/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      pushSaves(page, saves)

      await test.step("empty the required notes", async () => {
        await notesTab.click()
        await page.getByRole("textbox", { name: /^Notes/ }).fill("")
      })

      await test.step("change the title in the first tab and save", async () => {
        await page.getByRole("tab", { name: "Basics" }).click()
        await page.getByRole("textbox", { name: /^Title/ }).fill("Rye bread")
        await page.getByRole("button", { name: "Save", exact: true }).click()
      })

      await test.step("the tab of the notes counts the error, and nothing is sent", async () => {
        await expect(notesTab.getByLabel("1 error")).toBeVisible()
        expect(saves).toHaveLength(0)
      })
    })

    test("an empty tab with validationScope does not block a save of another tab", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Salad",
        notes: "Serve cold",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        status: null,
        mostra_base_version: 1,
      })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("the tab is empty", async () => {
        await page.getByRole("tab", { name: "Kitchen" }).click()
        await expect(
          page.getByRole("combobox", { name: /^Kitchen status/ })
        ).toHaveText("Select")
      })

      await test.step("change the title in the first tab and save", async () => {
        await page.getByRole("tab", { name: "Basics" }).click()
        await page.getByRole("textbox", { name: /^Title/ }).fill("Greek salad")
        const body = await saveDocument(page)

        expect(body).toMatchObject({ title: "Greek salad" })
        expect(body).not.toHaveProperty("status")
      })
    })

    test("a tab with validationScope filled in part blocks its save", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Curry",
        notes: "Toast the spices",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        status: null,
        mostra_base_version: 1,
      })
      const saves: Request[] = []
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      pushSaves(page, saves)

      await test.step("fill in its optional field alone and save", async () => {
        await page.getByRole("tab", { name: "Kitchen" }).click()
        await page.getByRole("spinbutton", { name: /^Servings/ }).fill("4")
        await page.getByRole("button", { name: "Save", exact: true }).click()
      })

      await test.step("its required field shows the error, and nothing is sent", async () => {
        await expect(
          page.getByRole("tabpanel", { name: /^Kitchen/ }).getByText("Required")
        ).toBeVisible()
        expect(saves).toHaveLength(0)
      })
    })

    test("a tab with validationScope is saved once all of it is emptied", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Omelette",
        notes: "Low heat",
        servings: 2,
        status: "tested",
      })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("empty both of its fields", async () => {
        await page.getByRole("tab", { name: "Kitchen" }).click()
        await page.getByRole("spinbutton", { name: /^Servings/ }).fill("")
        await page.getByRole("combobox", { name: /^Kitchen status/ }).click()
        await page.getByRole("option", { name: "Clear" }).click()
      })

      await test.step("save, and both are sent empty", async () => {
        expect(await saveDocument(page)).toEqual({
          servings: null,
          status: null,
          mostra_base_version: expect.any(Number),
        })
      })
    })
  }
)
