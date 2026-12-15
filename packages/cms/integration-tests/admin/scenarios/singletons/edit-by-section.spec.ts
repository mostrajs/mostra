import { expect, test } from "@playwright/test"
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
      description: "sub-section-edit-mode, E1, E2, E3, E5 and E6",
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
  }
)
