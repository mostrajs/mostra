import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { getDocument } from "../../utils/api/get-document"
import { publishDocument } from "../../utils/api/publish-document"
import { updateDocument } from "../../utils/api/update-document"
import { addRequestGate } from "../../utils/page/add-request-gate"
import { ACTION_PATH } from "../../utils/page/constants/document-path"
import { getComboboxBox } from "../../utils/page/get-combobox-box"
import { isSaveRequest } from "../../utils/page/is-save-request"
import { openBlockMenu } from "../../utils/page/open-block-menu"
import { openDocumentMenu } from "../../utils/page/open-document-menu"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a form while an action on its document runs",
  {
    annotation: { type: "spec", description: "sub-section-edit-mode, E20" },
  },
  () => {
    test("the fields and the blocks are locked while a save runs", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Pho",
        notes: "Char the onion",
        status: "tested",
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      const headings = page.getByRole("textbox", { name: /^Heading/ })
      const addBlock = page.getByRole("button", { name: "Add block" }).last()
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      const openGate = await addRequestGate(page, "POST")

      await test.step("add two blocks", async () => {
        for (const [index, text] of ["Boil", "Serve"].entries()) {
          await addBlock.click()
          await page.getByRole("menuitem", { name: "Step" }).click()
          await headings.nth(index).fill(text)
        }
      })

      await test.step("save, and nothing can be changed before the answer comes", async () => {
        const sent = page.waitForRequest(isSaveRequest)
        const save = saveDocument(page)

        await sent
        await expect(title).toBeDisabled()
        await expect(headings.first()).toBeDisabled()
        await expect(addBlock).toBeDisabled()
        await openBlockMenu(page, 0)
        await expect(
          page.getByRole("menuitem", { name: "Move down" })
        ).toBeDisabled()
        await expect(
          page.getByRole("menuitem", { name: "Remove" })
        ).toBeDisabled()
        await page.keyboard.press("Escape")
        openGate()
        await save
      })

      await test.step("the form is open again, and a toast says it is saved", async () => {
        await expect(page.getByText("Changes saved")).toBeVisible()
        await expect(title).toBeEnabled()
        await expect(headings.first()).toBeEnabled()
        await expect(addBlock).toBeEnabled()
      })

      await test.step("move a block, and each one is saved under its own id", async () => {
        const { document } = await getDocument(page.request, "recipe", id)
        const [boil, serve] = document.sections as { id: string }[]

        await openBlockMenu(page, 0)
        await page.getByRole("menuitem", { name: "Move down" }).click()

        expect(await saveDocument(page)).toMatchObject({
          sections: [
            { id: serve.id, heading: "Serve" },
            { id: boil.id, heading: "Boil" },
          ],
        })
      })
    })

    test("a rich text is locked in its place while a save runs", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Borscht",
        notes: "Grate the beets",
        status: "tested",
        summary: {
          root: {
            type: "root",
            children: [
              {
                type: "paragraph",
                children: [
                  { type: "text", text: "Serve with cream", format: 0 },
                ],
              },
            ],
          },
        },
      })
      const summary = page.getByRole("textbox", { name: /^Summary/ })
      const text = summary.getByText("Serve with cream")
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await page.getByRole("textbox", { name: /^Title/ }).fill("Cold borscht")
      await expect(summary).toBeEditable()
      const place = await text.boundingBox()
      const openGate = await addRequestGate(page, "POST")

      await test.step("save, and the text cannot be edited and does not move", async () => {
        const save = saveDocument(page)

        await expect(summary).toHaveAttribute("contenteditable", "false")
        expect(await text.boundingBox()).toEqual(place)
        openGate()
        await save
      })

      await test.step("the text can be edited again", async () => {
        await expect(summary).toHaveAttribute("contenteditable", "true")
      })
    })

    test("a combobox keeps its values while a save runs", async ({ page }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Laksa",
        notes: "Toast the paste",
        status: "tested",
        cover: "bowl",
        labels: ["spicy"],
      })
      const dish = getComboboxBox(page, "Serving dish")
      const taste = getComboboxBox(page, "Taste")
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      await expect(dish.getByRole("button")).toHaveCount(2)
      await page.getByRole("textbox", { name: /^Title/ }).fill("Curry laksa")
      const openGate = await addRequestGate(page, "POST")
      const save = saveDocument(page)

      await test.step("one value cannot be cleared, and a pick does not change it", async () => {
        await expect(
          page.getByRole("combobox", { name: "Serving dish" })
        ).toBeDisabled()
        await expect(dish.getByRole("button")).toHaveCount(1)
        await dish.getByRole("button").last().click()
        await page.getByRole("option", { name: "Plate" }).click()
        await expect(dish).toHaveText("Bowl")
      })

      await test.step("several values cannot be removed or added", async () => {
        await expect(
          page.getByRole("combobox", { name: "Taste" })
        ).toBeDisabled()
        await taste.getByRole("button").first().click()
        await expect(taste).toHaveText("Spicy")
        await taste.getByRole("button").last().click()
        await page.getByRole("option", { name: "Sour" }).click()
        await page.keyboard.press("Escape")
        await expect(taste).toHaveText("Spicy")
      })

      await test.step("after the save nothing is changed, and the value can be cleared", async () => {
        openGate()
        await save
        await expect(dish.getByRole("button")).toHaveCount(2)
        await expect(dish).toHaveText("Bowl")
        await expect(taste).toHaveText("Spicy")
        await expect(
          page.getByRole("button", { name: "Save", exact: true })
        ).toBeDisabled()
        await dish.getByRole("button").first().click()

        expect(await saveDocument(page)).toMatchObject({ cover: null })
      })
    })

    test("a drawer is locked while its save runs", async ({ page }) => {
      await createDocument(page.request, "settings_link", {
        label: "Opening hours",
        url: "https://example.com/hours",
      })
      const drawer = page.getByRole("dialog")
      const label = drawer.getByRole("textbox", { name: /^Label/ })
      await page.goto("/app/cms/settings")
      await page
        .getByRole("cell", { name: "Opening hours", exact: true })
        .click()
      await label.fill("Hours")
      const openGate = await addRequestGate(page, "POST")

      await test.step("save, and no field can be changed", async () => {
        const save = saveDocument(page, drawer)

        await expect(label).toBeDisabled()
        await expect(
          drawer.getByRole("textbox", { name: /^URL/ })
        ).toBeDisabled()
        openGate()
        await save
      })

      await test.step("the drawer closes, and a toast says it is saved", async () => {
        await expect(drawer).toBeHidden()
        await expect(page.getByText("Changes saved")).toBeVisible()
      })
    })

    test("the form of a new document is locked while the create runs", async ({
      page,
    }) => {
      const modal = page.getByRole("dialog")
      const label = modal.getByRole("textbox", { name: /^Label/ })
      await page.goto("/app/cms/settings/tables/settings_link/create")
      await label.fill("Careers")
      const openGate = await addRequestGate(page, "POST")

      await test.step("create, and the field cannot be changed", async () => {
        const save = saveDocument(page, modal, "Create")

        await expect(label).toBeDisabled()
        openGate()
        await save
      })

      await test.step("the modal closes, and a toast says it is created", async () => {
        await expect(modal).toBeHidden()
        await expect(page.getByText("Link created")).toBeVisible()
      })
    })

    test("a toast shows that a discard runs, and then its result", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Hummus",
        notes: "Peel the chickpeas",
        status: "tested",
      })
      await publishDocument(page.request, "recipe", id, 1)
      await updateDocument(page.request, "recipe", id, {
        title: "Beet hummus",
        notes: "Peel the chickpeas",
        mostra_base_version: 2,
      })
      const title = page.getByRole("textbox", { name: /^Title/ })
      const running = page.getByText("Discarding changes", { exact: true })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      const openGate = await addRequestGate(page, "POST", ACTION_PATH)

      await test.step("discard the draft, and the form is locked", async () => {
        await openDocumentMenu(page)
        await page.getByRole("menuitem", { name: "Discard changes" }).click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Discard changes" })
          .click()

        await expect(running).toBeVisible()
        await expect(title).toBeDisabled()
      })

      await test.step("the result takes the place of the loader", async () => {
        openGate()

        await expect(page.getByText("Changes discarded")).toBeVisible()
        await expect(running).toBeHidden()
        await expect(title).toHaveValue("Hummus")
        await expect(title).toBeEnabled()
      })
    })

    test("the toast of a delete gives its result also when the editor left the page", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "recipe", {
        title: "Burnt toast",
        notes: "Do not repeat",
        status: "tested",
      })
      const running = page.getByText("Deleting the document", { exact: true })
      await page.goto(`/app/cms/recipe/recipe/${id}`)
      const openGate = await addRequestGate(page, "DELETE")

      await test.step("delete the document, and the form is locked", async () => {
        await openDocumentMenu(page)
        await page.getByRole("menuitem", { name: "Delete" }).click()
        await page
          .getByRole("alertdialog")
          .getByRole("button", { name: "Delete" })
          .click()

        await expect(running).toBeVisible()
        await expect(
          page.getByRole("textbox", { name: /^Title/ })
        ).toBeDisabled()
      })

      await test.step("go to the settings before the answer comes", async () => {
        await page.getByRole("link", { name: "Settings" }).first().click()
        await expect(page.getByRole("textbox", { name: /^Title/ })).toBeHidden()
        await expect(running).toBeVisible()
      })

      await test.step("the result takes the place of the loader", async () => {
        openGate()

        await expect(page.getByText("Document deleted")).toBeVisible()
        await expect(running).toBeHidden()
      })
    })
  }
)
