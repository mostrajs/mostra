import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { DOCUMENT_PATH } from "../../utils/page/constants/document-path"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the form after a save",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E17",
    },
  },
  () => {
    test("a save keeps the open tab, the open block and what is typed next", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Ramen",
        notes: "Rest the dough",
        status: "tested",
        sections: [{ mostra_block_type: "step", heading: "Boil" }],
      })
      const kitchenTab = page.getByRole("tab", { name: "Kitchen" })
      const servings = page.getByRole("spinbutton", { name: /^Servings/ })
      const heading = page.getByRole("textbox", { name: /^Heading/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("change the title, a block and another tab", async () => {
        await page.getByRole("textbox", { name: /^Title/ }).fill("Miso ramen")
        await page.getByRole("button", { name: "Show fields" }).click()
        await heading.fill("Simmer")
        await kitchenTab.click()
        await servings.fill("2")
      })

      const openGate = await addRequestGate(page, "GET")

      await test.step("save, and type before the page reads the document again", async () => {
        expect(await saveDocument(page)).toMatchObject({
          title: "Miso ramen",
          servings: 2,
        })
        await servings.fill("3")
        openGate()
        await expect(
          page.getByRole("heading", { name: "Miso ramen", level: 1 })
        ).toBeVisible()
      })

      await test.step("the tab and the block are open, and the typed value is there", async () => {
        await expect(kitchenTab).toHaveAttribute("aria-selected", "true")
        await expect(heading).toHaveValue("Simmer")
        await expect(servings).toHaveValue("3")
      })

      await test.step("save the typed value from the version just saved", async () => {
        expect(await saveDocument(page)).toEqual({
          servings: 3,
          difficulty: "easy",
          status: "tested",
          mostra_base_version: 2,
        })
      })
    })

    test("a new block keeps its id in the next save", async ({ page }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Dumplings",
        notes: "Fold tightly",
        status: "tested",
      })
      const heading = page.getByRole("textbox", { name: /^Heading/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("add a block and save", async () => {
        await page.getByRole("button", { name: "Add block" }).click()
        await page.getByRole("menuitem", { name: "Step" }).click()
        await heading.fill("Fold")

        expect(await saveDocument(page)).toMatchObject({
          sections: [{ mostra_block_type: "step", heading: "Fold" }],
        })
      })

      await test.step("change the block and save it under its id", async () => {
        await heading.fill("Steam")

        expect(await saveDocument(page)).toEqual({
          sections: [
            {
              id: expect.any(String),
              mostra_block_type: "step",
              heading: "Steam",
              tips: [],
            },
          ],
          mostra_base_version: 2,
        })
      })
    })

    test("a read that fails after a save keeps the form and what is typed", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Pho",
        notes: "Char the onion",
        status: "tested",
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      let failedReads = 0
      await page.goto(`/app/cms/recipe/recipe/${id}`)

      await test.step("change the title, and save while every read of the document fails", async () => {
        await title.fill("Beef pho")
        await page.route(
          ({ pathname }) => DOCUMENT_PATH.test(pathname),
          (route) =>
            route.request().method() === "GET"
              ? route.fulfill({ status: 500, json: { message: "Server down" } })
              : route.continue()
        )
        page.on("response", (answer) => {
          if (
            answer.url().includes(`/documents/${id}`) &&
            answer.status() === 500
          ) {
            failedReads += 1
          }
        })

        expect(await saveDocument(page)).toMatchObject({ title: "Beef pho" })
        // The read after the save, and the Admin's one retry of it.
        await expect.poll(() => failedReads).toBe(2)
      })

      await test.step("the form stays, and takes what is typed", async () => {
        await title.fill("Chicken pho")
        await expect(page.getByText("500 - Internal server error")).toBeHidden()
      })

      await test.step("save again once the reads pass", async () => {
        await page.unrouteAll()

        expect(await saveDocument(page)).toMatchObject({
          title: "Chicken pho",
        })
      })
    })
  }
)
