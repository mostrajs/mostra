import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { chooseMediaFile } from "../../utils/page/choose-media-file"
import { openMediaMenu } from "../../utils/page/open-media-menu"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a media field",
  {
    annotation: { type: "spec", description: "sub-test-coverage, C5" },
  },
  () => {
    test("a chosen file is uploaded at the save, and its id is saved", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Pierogi",
        notes: "Rest the dough",
        status: "reviewed",
      })
      const uploads: string[] = []
      page.on("request", (request) => {
        const { pathname } = new URL(request.url())

        if (request.method() === "POST" && pathname === "/admin/cms/media") {
          uploads.push(pathname)
        }
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("choose a file, and its name shows before any upload", async () => {
        await chooseMediaFile(page, "Add a file", "dough.png")
        await expect(page.getByText("dough.png")).toBeVisible()
        expect(uploads).toHaveLength(0)
      })

      await test.step("save, and the file is uploaded once and its id is saved", async () => {
        expect(await saveDocument(page)).toMatchObject({
          gallery: [expect.stringMatching(/^\d+-dough\.png$/)],
        })
        expect(uploads).toHaveLength(1)
      })

      await test.step("load the page again, and the field shows the file", async () => {
        await page.reload()
        await expect(page.getByText("dough.png")).toBeVisible()
      })
    })

    test("a removed file is gone after the save", async ({ page }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Gnocchi",
        notes: "Boil the potatoes",
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("save two files", async () => {
        await chooseMediaFile(page, "Add a file", "potatoes.png")
        await chooseMediaFile(page, "Add a file", "sauce.png")

        expect(await saveDocument(page)).toMatchObject({
          gallery: [
            expect.stringContaining("potatoes.png"),
            expect.stringContaining("sauce.png"),
          ],
        })
      })

      await test.step("remove the first one, and the other one is saved", async () => {
        await openMediaMenu(page, "potatoes.png")
        await page.getByRole("menuitem", { name: "Remove" }).click()
        await expect(page.getByText("potatoes.png")).toBeHidden()

        expect(await saveDocument(page)).toMatchObject({
          gallery: [expect.stringContaining("sauce.png")],
        })
      })

      await test.step("remove the last one, and the field is saved empty", async () => {
        await openMediaMenu(page, "sauce.png")
        await page.getByRole("menuitem", { name: "Remove" }).click()

        const { gallery } = await saveDocument(page)
        expect(gallery ?? []).toEqual([])
      })

      await test.step("load the page again, and the field is empty", async () => {
        await page.reload()
        await expect(
          page.getByRole("button", { name: "Add a file" })
        ).toBeVisible()
        await expect(page.getByText("sauce.png")).toBeHidden()
      })
    })

    test("a full field takes no more files until one is removed", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Paella",
        notes: "Toast the rice",
        status: "reviewed",
      })
      const addFile = page.getByRole("button", { name: "Add a file" })
      const fullMessage = page.getByText(
        "This field holds at most 3 files. Remove one to add another."
      )
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("choose three files, and the field says it is full", async () => {
        await chooseMediaFile(page, "Add a file", "rice.png")
        await chooseMediaFile(page, "Add a file", "saffron.png")
        await expect(fullMessage).toBeHidden()
        await chooseMediaFile(page, "Add a file", "shrimps.png")
        await expect(fullMessage).toBeVisible()
        await expect(addFile).toBeHidden()
      })

      await test.step("remove one, and the field takes a file again", async () => {
        await openMediaMenu(page, "saffron.png")
        await page.getByRole("menuitem", { name: "Remove" }).click()
        await expect(fullMessage).toBeHidden()
        await expect(addFile).toBeVisible()
      })
    })

    test("a title that starts like the value of a chosen file is saved as a text", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Contract",
        notes: "Ask the lawyer",
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("type the title and save", async () => {
        await page
          .getByRole("textbox", { name: /^Title/ })
          .fill("pending: legal review")

        expect(await saveDocument(page)).toMatchObject({
          title: "pending: legal review",
        })
      })
    })
  }
)
