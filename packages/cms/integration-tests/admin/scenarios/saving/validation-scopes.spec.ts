import { expect, type Request, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { pushSaves } from "../../utils/page/push-saves"
import { saveDocument } from "../../utils/page/save-document"
import { updateDocument } from "../../utils/api/update-document"

// The post's tabs: Basics and Notes share their section's scope, and Editorial has `validationScope`.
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
      const { id } = await createDocument(page.request, "post", {
        title: "Bread",
        notes: "Knead",
        status: "reviewed",
      })
      const saves: Request[] = []
      const notesTab = page.getByRole("tab", { name: /^Notes/ })
      await page.goto(`/app/cms/post/post/${id}`)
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
      const { id } = await createDocument(page.request, "post", {
        title: "Salad",
        notes: "Serve cold",
        status: "reviewed",
      })
      await updateDocument(page.request, "post", id, {
        status: null,
        mostra_base_version: 1,
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("the tab is empty", async () => {
        await page.getByRole("tab", { name: "Editorial" }).click()
        await expect(
          page.getByRole("combobox", { name: /^Editorial status/ })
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
      const { id } = await createDocument(page.request, "post", {
        title: "Curry",
        notes: "Toast the spices",
        status: "reviewed",
      })
      await updateDocument(page.request, "post", id, {
        status: null,
        mostra_base_version: 1,
      })
      const saves: Request[] = []
      await page.goto(`/app/cms/post/post/${id}`)
      pushSaves(page, saves)

      await test.step("fill in its optional field alone and save", async () => {
        await page.getByRole("tab", { name: "Editorial" }).click()
        await page.getByRole("spinbutton", { name: /^Reading time/ }).fill("4")
        await page.getByRole("button", { name: "Save", exact: true }).click()
      })

      await test.step("its required field shows the error, and nothing is sent", async () => {
        await expect(
          page
            .getByRole("tabpanel", { name: /^Editorial/ })
            .getByText("Required")
        ).toBeVisible()
        expect(saves).toHaveLength(0)
      })
    })

    test("the error of a tab with validationScope goes once the tab is emptied again", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Dal",
        notes: "Rinse the lentils",
        status: "reviewed",
      })
      await updateDocument(page.request, "post", id, {
        status: null,
        mostra_base_version: 1,
      })
      const editorialTab = page.getByRole("tab", { name: /^Editorial/ })
      const required = page
        .getByRole("tabpanel", { name: /^Editorial/ })
        .getByText("Required", { exact: true })
      const readingTime = page.getByRole("spinbutton", {
        name: /^Reading time/,
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("fill in its optional field alone and save", async () => {
        await editorialTab.click()
        await readingTime.fill("4")
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(required).toBeVisible()
        await expect(editorialTab.getByLabel("1 error")).toBeVisible()
      })

      await test.step("another value of the field keeps the error", async () => {
        await readingTime.fill("6")

        await expect(required).toBeVisible()
      })

      await test.step("empty the field, and the error and its count are gone", async () => {
        await readingTime.fill("")

        await expect(required).toBeHidden()
        await expect(editorialTab.getByLabel("1 error")).toBeHidden()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a tab with validationScope is saved once all of it is emptied", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Omelette",
        notes: "Low heat",
        reading_time: 2,
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("empty its fields but the one that keeps its default", async () => {
        await page.getByRole("tab", { name: "Editorial" }).click()
        await page.getByRole("spinbutton", { name: /^Reading time/ }).fill("")
        await page.getByRole("combobox", { name: /^Editorial status/ }).click()
        await page.getByRole("option", { name: "Clear" }).click()
      })

      await test.step("save, and they are sent empty beside the default", async () => {
        expect(await saveDocument(page)).toEqual({
          reading_time: null,
          layout: "standard",
          status: null,
          mostra_base_version: expect.any(Number),
        })
      })
    })

    test("a tab with validationScope says what it needs, by what is filled in", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Falafel",
        notes: "Soak overnight",
        status: "reviewed",
      })
      await updateDocument(page.request, "post", id, {
        status: null,
        mostra_base_version: 1,
      })
      const editorialTab = page.getByRole("tab", { name: /^Editorial/ })
      const editorial = page.getByRole("tabpanel", { name: /^Editorial/ })
      const readingTime = page.getByRole("spinbutton", {
        name: /^Reading time/,
      })
      await page.goto(`/app/cms/post/post/${id}`)
      await editorialTab.click()

      await test.step("the empty tab names the field it would need, and has no mark", async () => {
        await expect(
          editorial.getByText(
            "If you fill in anything here, also fill in: Editorial status",
            { exact: true }
          )
        ).toBeVisible()
        await expect(editorial.getByText("(Required to publish)")).toBeVisible()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("fill in its optional field, and the other one is required", async () => {
        await readingTime.fill("4")

        await expect(editorialTab.getByText("Incomplete")).toBeVisible()
        await expect(editorial.getByText("(Required to publish)")).toBeHidden()
      })

      await test.step("save, and the count of errors takes the place of the mark", async () => {
        await page.getByRole("button", { name: "Save", exact: true }).click()

        await expect(editorialTab.getByLabel("1 error")).toBeVisible()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("fill in the required field, and the tab is complete", async () => {
        await page.getByRole("combobox", { name: /^Editorial status/ }).click()
        await page.getByRole("option", { name: "Reviewed" }).click()

        await expect(editorialTab.getByLabel("1 error")).toBeHidden()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("empty both, and the tab is as it was", async () => {
        await readingTime.fill("")
        await expect(editorial.getByText("(Required to publish)")).toBeHidden()
        await page.getByRole("combobox", { name: /^Editorial status/ }).click()
        await page.getByRole("option", { name: "Clear" }).click()

        await expect(editorial.getByText("(Required to publish)")).toBeVisible()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a field with its defaultValue leaves a tab with validationScope empty, another value does not", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Shakshuka",
        notes: "Crack the eggs last",
        status: "reviewed",
      })
      await updateDocument(page.request, "post", id, {
        status: null,
        mostra_base_version: 1,
      })
      const editorialTab = page.getByRole("tab", { name: /^Editorial/ })
      const editorial = page.getByRole("tabpanel", { name: /^Editorial/ })
      const layout = page.getByRole("combobox", { name: /^Layout/ })
      await page.goto(`/app/cms/post/post/${id}`)
      await editorialTab.click()

      await test.step("the default alone requires nothing", async () => {
        await expect(layout).toHaveText("Standard")
        await expect(editorial.getByText("(Required to publish)")).toBeVisible()
        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
      })

      await test.step("pick another option, and the required field is missing", async () => {
        await layout.click()
        await page.getByRole("option", { name: "Wide" }).click()

        await expect(editorialTab.getByText("Incomplete")).toBeVisible()
        await expect(editorial.getByText("(Required to publish)")).toBeHidden()
      })

      await test.step("pick the default again, and the tab is empty", async () => {
        await layout.click()
        await page.getByRole("option", { name: "Standard" }).click()

        await expect(editorialTab.getByText("Incomplete")).toBeHidden()
        await expect(editorial.getByText("(Required to publish)")).toBeVisible()
      })
    })

    test("a tab without validationScope and the form of a new document say nothing of it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Tabbouleh",
        notes: "Chop finely",
        status: "reviewed",
      })
      const hint = page.getByText(/^If you fill in anything here/)

      await test.step("empty the required field of the tab without the key", async () => {
        await page.goto(`/app/cms/post/post/${id}`)
        await page.getByRole("tab", { name: "Notes" }).click()
        await page.getByRole("textbox", { name: /^Notes/ }).fill("")

        await expect(
          page.getByRole("tab", { name: "Notes" }).getByText("Incomplete")
        ).toBeHidden()
        await expect(hint).toBeHidden()
      })

      await test.step("open the form of a new document, whose tab needs its field", async () => {
        await page.goto("/app/cms/post/tables/post/create")
        const modal = page.getByRole("dialog")
        await modal.getByRole("tab", { name: "Editorial" }).click()

        await expect(
          modal.getByRole("combobox", { name: /^Editorial status/ })
        ).toBeVisible()
        await expect(
          modal
            .getByRole("tabpanel", { name: "Editorial" })
            .getByText("(Required to publish)")
        ).toBeHidden()
        await expect(hint).toBeHidden()
      })
    })
  }
)
