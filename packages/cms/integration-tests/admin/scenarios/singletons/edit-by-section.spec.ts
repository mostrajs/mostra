import { expect, test } from "@playwright/test"
import { getSingletonDocument } from "../../utils/api/get-singleton-document"
import { updateDocument } from "../../utils/api/update-document"
import { addEmptyList } from "../../utils/page/add-empty-list"
import { getSectionCard } from "../../utils/page/get-section-card"
import { clickSectionEdit } from "../../utils/page/click-section-edit"
import { isSaveRequest } from "../../utils/page/is-save-request"
import { openSectionDrawer } from "../../utils/page/open-section-drawer"
import { saveDocument } from "../../utils/page/save-document"

// The site settings have one document for the whole run, so no other file writes to them.
test.describe(
  "a singleton edited by section",
  {
    annotation: [
      {
        type: "spec",
        description: "sub-section-edit-mode, E1, E2, E3, E5, E6 and E19",
      },
      { type: "spec", description: "sub-default-values, V1, V2 and V7" },
    ],
  },
  () => {
    test("a section on its own page and one in a drawer are saved alone, the first time too", async ({
      page,
    }) => {
      const siteSettings = getSectionCard(page, "Site settings")
      const announcement = getSectionCard(page, "Announcement")
      const announcementField = page.getByRole("textbox", {
        name: /^Announcement/,
      })
      await page.goto("/app/cms/site_settings")

      await test.step("before any document, a card shows its default, and only an empty required field makes a card incomplete", async () => {
        await expect(
          siteSettings.getByText("Our shop", { exact: true })
        ).toBeVisible()
        await expect(siteSettings.getByText("Incomplete")).toBeHidden()
        await expect(announcement.getByText("Incomplete")).toBeVisible()
      })

      await test.step("open the incomplete section on its own page", async () => {
        await clickSectionEdit(page, "Announcement")

        await expect(page).toHaveURL(
          /\/app\/cms\/site_settings\/site_settings\/singleton\/announcement$/
        )
        await expect(page.getByRole("dialog")).toBeHidden()
        await expect(page.getByRole("textbox")).toHaveCount(1)
      })

      await test.step("save it, which creates the document, and the page stays open", async () => {
        await announcementField.fill("Try the soup")

        expect(await saveDocument(page)).toEqual({
          announcement: "Try the soup",
        })
        await expect(page).toHaveURL(/\/singleton\/announcement$/)
      })

      await test.step("the document has the default of the section that was not sent", async () => {
        expect(
          await getSingletonDocument(page.request, "site_settings")
        ).toMatchObject({ title: "Our shop", announcement: "Try the soup" })
      })

      await test.step("the section is in the main column, although it is placed on the side", async () => {
        const heading = page.getByRole("heading", {
          name: "Announcement",
          level: 2,
        })
        const details = page.getByRole("heading", { name: "Details" })
        await expect(heading).toBeVisible()
        await expect(details).toBeVisible()
        expect((await heading.boundingBox())!.x).toBeLessThan(
          (await details.boundingBox())!.x
        )
      })

      await test.step("save it again from the same page, which sends nothing of the other section", async () => {
        await announcementField.fill("Try the stew")

        expect(await saveDocument(page)).toEqual({
          announcement: "Try the stew",
          mostra_base_version: null,
        })
      })

      await test.step("the cards show the stored default and the announcement, and neither is incomplete", async () => {
        await page.goto("/app/cms/site_settings")
        await expect(
          siteSettings.getByText("Our shop", { exact: true })
        ).toBeVisible()
        await expect(
          announcement.getByText("Try the stew", { exact: true })
        ).toBeVisible()
        await expect(page.getByText("Incomplete")).toBeHidden()
      })

      await test.step("the drawer of the other section opens with the stored default, and saves a change of it", async () => {
        const drawer = await openSectionDrawer(page, "Site settings")
        const title = drawer.getByRole("textbox", { name: /^Title/ })
        await expect(title).toHaveValue("Our shop")
        await title.fill("Our blog")

        expect(await saveDocument(page, drawer)).toEqual({
          title: "Our blog",
          mostra_base_version: null,
        })
        await expect(drawer).toBeHidden()
      })

      await test.step("the cards show both", async () => {
        await expect(
          siteSettings.getByText("Our blog", { exact: true })
        ).toBeVisible()
        await expect(
          announcement.getByText("Try the stew", { exact: true })
        ).toBeVisible()
      })
    })

    test("a drawer opened again has what a colleague saved since", async ({
      page,
    }) => {
      const { id } = await getSingletonDocument(page.request, "site_settings")
      const drawer = page.getByRole("dialog")
      const title = drawer.getByRole("textbox", { name: /^Title/ })

      await test.step("open the section's drawer, then go back to the cards", async () => {
        await page.goto("/app/cms/site_settings")
        await openSectionDrawer(page, "Site settings")
        await expect(title).toBeVisible()
        await page.goBack()
        await expect(drawer).toBeHidden()
      })

      await test.step("a colleague saves, and the drawer opens with the new title", async () => {
        await updateDocument(page.request, "site_settings", id, {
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
      const stored = await getSingletonDocument(page.request, "site_settings")
      const showList = await addEmptyList(page, "site_settings")
      const drawer = page.getByRole("dialog")
      const title = drawer.getByRole("textbox", { name: /^Title/ })

      await test.step("open the drawer before any document is there, with the default in it", async () => {
        await page.goto("/app/cms/site_settings")
        await openSectionDrawer(page, "Site settings")
        await expect(title).toHaveValue("Our shop")
        await title.fill("Florist")
      })

      await test.step("the save is refused, as a colleague saved first", async () => {
        showList()
        const [request] = await Promise.all([
          page.waitForRequest(isSaveRequest),
          drawer.getByRole("button", { name: "Save", exact: true }).click(),
        ])

        expect(request.postDataJSON()).toEqual({ title: "Florist" })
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
