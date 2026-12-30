import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { uploadMedia } from "../../utils/api/upload-media"
import { openMediaLibrary } from "../../utils/page/open-media-library"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "the media library",
  {
    annotation: { type: "spec", description: "sub-admin-ui" },
  },
  () => {
    test("one ticked file goes into the field, and nothing ticks several", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Tagine",
        notes: "Soak the apricots",
        status: "reviewed",
      })
      const apricots = await uploadMedia(page.request, "tagine-apricots.png")
      await uploadMedia(page.request, "tagine-almonds.png")
      // The gallery takes no JPG.
      await uploadMedia(page.request, "tagine-lamb.jpg", {
        mimeType: "image/jpeg",
      })
      await page.goto(`/app/cms/post/post/${id}`)
      const library = await openMediaLibrary(page, "tagine")
      const checkboxes = library.getByRole("checkbox")
      const useFile = library.getByRole("button", { name: "Use file" })

      await test.step("the library lists the files of the field's types, a checkbox for each", async () => {
        await expect(library).toHaveAccessibleDescription(
          "Pick a file from the media library"
        )
        await expect(library.getByText("tagine-almonds.png")).toBeVisible()
        await expect(library.getByText("tagine-apricots.png")).toBeVisible()
        await expect(library.getByText("tagine-lamb.jpg")).toBeHidden()
        await expect(checkboxes).toHaveCount(2)
        await expect(useFile).toBeDisabled()
      })

      await test.step("tick one file and then the other, and only the last one is ticked", async () => {
        await checkboxes.first().click()
        await expect(checkboxes.first()).toBeChecked()
        await checkboxes.last().click()
        await expect(checkboxes.first()).not.toBeChecked()
        await expect(checkboxes.last()).toBeChecked()
      })

      await test.step("use the file and save, and its id is saved", async () => {
        await useFile.click()
        await expect(library).toBeHidden()
        await expect(page.getByText("tagine-apricots.png")).toBeVisible()

        expect(await saveDocument(page)).toMatchObject({ gallery: [apricots] })
      })
    })

    test("a new search clears the ticked file", async ({ page }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Ceviche",
        notes: "Squeeze the limes",
        status: "reviewed",
      })
      await uploadMedia(page.request, "ceviche-limes.png")
      await uploadMedia(page.request, "ceviche-onions.png")
      await page.goto(`/app/cms/post/post/${id}`)
      const library = await openMediaLibrary(page, "ceviche-limes")
      const search = library.getByPlaceholder("Search by file name")
      const checkbox = library.getByRole("checkbox")
      const useFile = library.getByRole("button", { name: "Use file" })

      await test.step("tick a file, and it can be used", async () => {
        await expect(checkbox).toHaveCount(1)
        await checkbox.click()
        await expect(useFile).toBeEnabled()
      })

      await test.step("search for another file, and nothing can be used", async () => {
        await search.fill("ceviche-onions")
        await expect(library.getByText("ceviche-onions.png")).toBeVisible()
        await expect(library.getByText("ceviche-limes.png")).toBeHidden()
        await expect(useFile).toBeDisabled()
      })

      await test.step("search for the first file again, and it is not ticked", async () => {
        await search.fill("ceviche-limes")
        await expect(library.getByText("ceviche-limes.png")).toBeVisible()
        await expect(checkbox).not.toBeChecked()
      })
    })

    test("a search that fails says so, and one that finds nothing says that", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Borscht",
        notes: "Grate the beets",
        status: "reviewed",
      })
      await uploadMedia(page.request, "borscht-beets.png")
      await page.route(
        ({ pathname, searchParams }) =>
          pathname === "/admin/cms/media" && searchParams.get("q") === "broken",
        (route) =>
          route.fulfill({ status: 500, json: { message: "Not available" } })
      )
      await page.goto(`/app/cms/post/post/${id}`)
      const library = await openMediaLibrary(page, "broken")
      const search = library.getByPlaceholder("Search by file name")
      const failed = library.getByText("Could not load the files")
      const noResults = library.getByText("No matching files")

      await test.step("the failed search shows the error", async () => {
        await expect(failed).toBeVisible()
        await expect(noResults).toBeHidden()
      })

      await test.step("search for a name no file has, and there are no matching files", async () => {
        await search.fill("no-such-file")
        await expect(noResults).toBeVisible()
        await expect(failed).toBeHidden()
      })

      await test.step("search for a file, and the library shows it", async () => {
        await search.fill("borscht")
        await expect(library.getByText("borscht-beets.png")).toBeVisible()
      })
    })
  }
)
