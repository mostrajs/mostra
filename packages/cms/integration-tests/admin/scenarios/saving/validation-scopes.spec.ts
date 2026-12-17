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
      description: "sub-section-edit-mode, E3, E15 and E18",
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

    test("the error of a tab with validationScope goes once the tab is emptied again", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Dal",
        notes: "Rinse the lentils",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        status: null,
        mostra_base_version: 1,
      })
      const kitchenTab = page.getByRole("tab", { name: /^Kitchen/ })
      const required = page
        .getByRole("tabpanel", { name: /^Kitchen/ })
        .getByText("Required", { exact: true })
      const servings = page.getByRole("spinbutton", { name: /^Servings/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("fill in its optional field alone and save", async () => {
        await kitchenTab.click()
        await servings.fill("4")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(required).toBeVisible()
        await expect(kitchenTab.getByLabel("1 error")).toBeVisible()
      })

      await test.step("another value of the field keeps the error", async () => {
        await servings.fill("6")

        await expect(required).toBeVisible()
      })

      await test.step("empty the field, and the error and its count are gone", async () => {
        await servings.fill("")

        await expect(required).toBeHidden()
        await expect(kitchenTab.getByLabel("1 error")).toBeHidden()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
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

      await test.step("empty its fields but the one that keeps its default", async () => {
        await page.getByRole("tab", { name: "Kitchen" }).click()
        await page.getByRole("spinbutton", { name: /^Servings/ }).fill("")
        await page.getByRole("combobox", { name: /^Kitchen status/ }).click()
        await page.getByRole("option", { name: "Clear" }).click()
      })

      await test.step("save, and they are sent empty beside the default", async () => {
        expect(await saveDocument(page)).toEqual({
          servings: null,
          difficulty: "easy",
          status: null,
          mostra_base_version: expect.any(Number),
        })
      })
    })

    test("a tab with validationScope says what it needs, by what is filled in", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Falafel",
        notes: "Soak overnight",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        status: null,
        mostra_base_version: 1,
      })
      const kitchenTab = page.getByRole("tab", { name: /^Kitchen/ })
      const kitchen = page.getByRole("tabpanel", { name: /^Kitchen/ })
      const servings = page.getByRole("spinbutton", { name: /^Servings/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await kitchenTab.click()

      await test.step("the empty tab names the field it would need, and has no mark", async () => {
        await expect(
          kitchen.getByText(
            "If you fill in anything here, also fill in: Kitchen status",
            { exact: true }
          )
        ).toBeVisible()
        await expect(kitchen.getByText("(Required to publish)")).toBeVisible()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("fill in its optional field, and the other one is required", async () => {
        await servings.fill("4")

        await expect(kitchenTab.getByText("Incomplete")).toBeVisible()
        await expect(kitchen.getByText("(Required to publish)")).toBeHidden()
      })

      await test.step("save, and the count of errors takes the place of the mark", async () => {
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(kitchenTab.getByLabel("1 error")).toBeVisible()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("fill in the required field, and the tab is complete", async () => {
        await page.getByRole("combobox", { name: /^Kitchen status/ }).click()
        await page.getByRole("option", { name: "Tested" }).click()

        await expect(kitchenTab.getByLabel("1 error")).toBeHidden()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("empty both, and the tab is as it was", async () => {
        await servings.fill("")
        await expect(kitchen.getByText("(Required to publish)")).toBeHidden()
        await page.getByRole("combobox", { name: /^Kitchen status/ }).click()
        await page.getByRole("option", { name: "Clear" }).click()

        await expect(kitchen.getByText("(Required to publish)")).toBeVisible()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a field with its defaultValue leaves a tab with validationScope empty, another value does not", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Shakshuka",
        notes: "Crack the eggs last",
        status: "tested",
      })
      await updateDocument(page.request, "recipe", id, {
        status: null,
        mostra_base_version: 1,
      })
      const kitchenTab = page.getByRole("tab", { name: /^Kitchen/ })
      const kitchen = page.getByRole("tabpanel", { name: /^Kitchen/ })
      const difficulty = page.getByRole("combobox", { name: /^Difficulty/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await kitchenTab.click()

      await test.step("the default alone requires nothing", async () => {
        await expect(difficulty).toHaveText("Easy")
        await expect(kitchen.getByText("(Required to publish)")).toBeVisible()
        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("pick another option, and the required field is missing", async () => {
        await difficulty.click()
        await page.getByRole("option", { name: "Hard" }).click()

        await expect(kitchenTab.getByText("Incomplete")).toBeVisible()
        await expect(kitchen.getByText("(Required to publish)")).toBeHidden()
      })

      await test.step("pick the default again, and the tab is empty", async () => {
        await difficulty.click()
        await page.getByRole("option", { name: "Easy" }).click()

        await expect(kitchenTab.getByText("Incomplete")).toBeHidden()
        await expect(kitchen.getByText("(Required to publish)")).toBeVisible()
      })
    })

    test("a tab without validationScope and the form of a new document say nothing of it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Tabbouleh",
        notes: "Chop finely",
        status: "tested",
      })
      const hint = page.getByText(/^If you fill in anything here/)

      await test.step("empty the required field of the tab without the key", async () => {
        await page.goto(`/app/cms/recipe/recipe/${id}`)
        await page.getByRole("tab", { name: "Notes" }).click()
        await page.getByRole("textbox", { name: /^Notes/ }).fill("")

        await expect(
          page.getByRole("tab", { name: "Notes" }).getByText("Incomplete")
        ).toBeHidden()
        await expect(hint).toBeHidden()
      })

      await test.step("open the form of a new document, whose tab needs its field", async () => {
        await page.goto("/app/cms/recipe/tables/recipe/create")
        const modal = page.getByRole("dialog")
        await modal.getByRole("tab", { name: "Kitchen" }).click()

        await expect(
          modal.getByRole("combobox", { name: /^Kitchen status/ })
        ).toBeVisible()
        await expect(
          modal
            .getByRole("tabpanel", { name: "Kitchen" })
            .getByText("(Required to publish)")
        ).toBeHidden()
        await expect(hint).toBeHidden()
      })
    })
  }
)
