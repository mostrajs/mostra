import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { isSaveRequest } from "../../utils/page/is-save-request"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the form after a save",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E17" },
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

    test("what is typed while a save runs waits for the next save", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Pho",
        notes: "Char the onion",
        servings: 2,
        status: "tested",
      })
      const servings = page.getByRole("spinbutton", { name: /^Servings/ })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await page.getByRole("tab", { name: "Kitchen" }).click()
      const openGate = await addRequestGate(page, "POST")

      await test.step("save, and type before the answer comes", async () => {
        await servings.fill("4")
        const sent = page.waitForRequest(isSaveRequest)
        const save = saveDocument(page)

        await sent
        await servings.fill("6")
        openGate()
        expect(await save).toMatchObject({ servings: 4 })
      })

      await test.step("save the typed value", async () => {
        await expect(servings).toHaveValue("6")
        expect(await saveDocument(page)).toEqual({
          servings: 6,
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
  }
)
