import { expect, test } from "@playwright/test"
import { getSingletonDocument } from "../../utils/api/get-singleton-document"
import { updateDocument } from "../../utils/api/update-document"
import { addEmptyList } from "../../utils/page/add-empty-list"
import { getSectionCard } from "../../utils/page/get-section-card"
import { clickSectionEdit } from "../../utils/page/click-section-edit"
import { openSection } from "../../utils/page/open-section"
import { saveDocument } from "../../utils/page/save-document"

// The settings have one document for the whole run, so no other file writes to them.
test.describe(
  "a singleton edited by section",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E1, E2, E3, E5, E6 and E19",
    },
  },
  () => {
    test("a section in a drawer and one on its own page are saved alone, the first time too", async ({
      page,
    }) => {
      const settings = getSectionCard(page, "Settings")
      const note = getSectionCard(page, "Note")
      await page.goto("/app/cms/settings")

      await test.step("only the card with an empty required field is incomplete", async () => {
        await expect(note.getByText("Incomplete")).toBeVisible()
        await expect(settings).toBeVisible()
        await expect(settings.getByText("Incomplete")).toBeHidden()
      })

      await test.step("save the section in its drawer, which creates the document", async () => {
        const drawer = await openSection(page, "Settings")
        await drawer.getByRole("textbox", { name: /^Title/ }).fill("Kitchen")

        expect(await saveDocument(page, drawer)).toEqual({ title: "Kitchen" })
        await expect(drawer).toBeHidden()
      })

      await test.step("open the other section, still incomplete, on its own page", async () => {
        await expect(
          settings.getByText("Kitchen", { exact: true })
        ).toBeVisible()
        await expect(note.getByText("Incomplete")).toBeVisible()
        await clickSectionEdit(page, "Note")

        await expect(page).toHaveURL(
          /\/app\/cms\/settings\/settings\/singleton\/note$/
        )
        await expect(page.getByRole("dialog")).toBeHidden()
      })

      await test.step("it is alone there, in the main column, although it is placed on the side", async () => {
        const heading = page.getByRole("heading", { name: "Note", level: 2 })
        const details = page.getByRole("heading", { name: "Details" })
        await expect(heading).toBeVisible()
        await expect(details).toBeVisible()
        await expect(page.getByRole("textbox")).toHaveCount(1)
        expect((await heading.boundingBox())!.x).toBeLessThan(
          (await details.boundingBox())!.x
        )
      })

      await test.step("save it, and the page stays open", async () => {
        await page
          .getByRole("textbox", { name: /^Featured note/ })
          .fill("Try the soup")

        expect(await saveDocument(page)).toEqual({
          featured_note: "Try the soup",
          mostra_base_version: null,
        })
        await expect(page).toHaveURL(/\/singleton\/note$/)
      })

      await test.step("the cards show both, and neither is incomplete", async () => {
        await page.goto("/app/cms/settings")
        await expect(
          settings.getByText("Kitchen", { exact: true })
        ).toBeVisible()
        await expect(
          note.getByText("Try the soup", { exact: true })
        ).toBeVisible()
        await expect(page.getByText("Incomplete")).toBeHidden()
      })
    })

    test("a drawer opened again has what a colleague saved since", async ({
      page,
    }) => {
      const { id } = await getSingletonDocument(page.request, "settings")
      const drawer = page.getByRole("dialog")
      const title = drawer.getByRole("textbox", { name: /^Title/ })

      await test.step("open the section's drawer, then go back to the cards", async () => {
        await page.goto("/app/cms/settings")
        await openSection(page, "Settings")
        await expect(title).toBeVisible()
        await page.goBack()
        await expect(drawer).toBeHidden()
      })

      await test.step("a colleague saves, and the drawer opens with the new title", async () => {
        await updateDocument(page.request, "settings", id, {
          title: "Bakery",
          mostra_base_version: null,
        })
        await page.goForward()

        await expect(title).toHaveValue("Bakery")
      })
    })

    test("a first save after a colleague's keeps what was typed in the drawer, and the next one passes", async ({
      page,
    }) => {
      const stored = await getSingletonDocument(page.request, "settings")
      const showList = await addEmptyList(page, "settings")
      const drawer = page.getByRole("dialog")
      const title = drawer.getByRole("textbox", { name: /^Title/ })

      await test.step("open the drawer before any document is there", async () => {
        await page.goto("/app/cms/settings")
        await openSection(page, "Settings")
        await expect(title).toHaveValue("")
        await title.fill("Florist")
      })

      await test.step("the save is refused, as a colleague saved first", async () => {
        showList()
        await drawer.getByRole("button", { name: "Save", exact: true }).click()

        await expect(
          page.getByText(/which already exists/).first()
        ).toBeVisible()
      })

      await test.step("the page reads the document, and the drawer keeps the typed title", async () => {
        await expect(
          page.getByText(String(stored.title), { exact: true })
        ).toBeVisible()
        await expect(title).toHaveValue("Florist")
      })

      await test.step("the next save changes the document", async () => {
        expect(await saveDocument(page, drawer)).toEqual({
          title: "Florist",
          mostra_base_version: null,
        })
        await expect(drawer).toBeHidden()
      })
    })
  }
)
