import { expect, test } from "@playwright/test"
import { MAX_FILE_SIZE } from "../../app/constants/media"
import { createDocument } from "../../utils/api/create-document"
import { buildMediaFile } from "../../utils/page/build-media-file"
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

    test("several files are added at once, as many as the field still takes", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Bouillabaisse",
        notes: "Clean the mussels",
        status: "reviewed",
      })
      const dropZone = page.getByRole("button", { name: "Add a file" })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("drop two files and one of a wrong type, and the two are added", async () => {
        const dataTransfer = await page.evaluateHandle(() => {
          const transfer = new DataTransfer()

          for (const [name, type] of [
            ["mussels.png", "image/png"],
            ["fennel.gif", "image/gif"],
            ["mullet.png", "image/png"],
          ]) {
            transfer.items.add(new File([name], name, { type }))
          }

          return transfer
        })
        await dropZone.dispatchEvent("drop", { dataTransfer })

        await expect(page.getByText("mussels.png")).toBeVisible()
        await expect(page.getByText("mullet.png")).toBeVisible()
        await expect(page.getByText("fennel.gif")).toBeHidden()
        await expect(
          page.getByText("This file type is not accepted. Use PNG, PDF.", {
            exact: true,
          })
        ).toBeVisible()
      })

      await test.step("choose two more, and only the first fits", async () => {
        const [fileChooser] = await Promise.all([
          page.waitForEvent("filechooser"),
          dropZone.click(),
        ])
        await fileChooser.setFiles(
          ["rouille.png", "croutons.png"].map((name) => buildMediaFile(name))
        )

        await expect(page.getByText("rouille.png")).toBeVisible()
        await expect(page.getByText("croutons.png")).toBeHidden()
        await expect(
          page.getByText(
            "This field holds at most 3 files. The other files were not added.",
            { exact: true }
          )
        ).toBeVisible()
      })

      await test.step("save, and the files are in the order they were added", async () => {
        expect(await saveDocument(page)).toMatchObject({
          gallery: [
            expect.stringMatching(/^\d+-mussels\.png$/),
            expect.stringMatching(/^\d+-mullet\.png$/),
            expect.stringMatching(/^\d+-rouille\.png$/),
          ],
        })
      })
    })

    test("a file of a wrong type or over the limit is refused before any upload", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Falafel",
        notes: "Soak the chickpeas",
        status: "reviewed",
      })
      const save = page.getByRole("button", { name: "Save", exact: true })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("choose a GIF, and a message names the types the field takes", async () => {
        await chooseMediaFile(page, "Add a file", "chickpeas.gif", {
          mimeType: "image/gif",
        })
        await expect(
          page.getByText("This file type is not accepted. Use PNG, PDF.", {
            exact: true,
          })
        ).toBeVisible()
      })

      await test.step("choose a file one byte over the limit, and a message names the limit", async () => {
        await chooseMediaFile(page, "Add a file", "fryer.png", {
          size: MAX_FILE_SIZE + 1,
        })
        await expect(
          page.getByText("Select a file of up to 100 KB", { exact: true })
        ).toBeVisible()
      })

      await test.step("the field holds neither, and there is nothing to save", async () => {
        await expect(page.getByText("chickpeas.gif")).toBeHidden()
        await expect(page.getByText("fryer.png")).toBeHidden()
        await expect(save).toBeDisabled()
      })
    })

    test("a file the server refuses stops the save, and the field names it with the reason and takes the focus", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Imam bayildi",
        notes: "Salt the aubergines",
        status: "reviewed",
      })
      const error = page.getByText(
        'Could not upload "recipe.pdf". The file type "application/pdf" is not allowed.',
        { exact: true }
      )
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("save a PNG and a PDF, which the field takes and the provider does not", async () => {
        await chooseMediaFile(page, "Add a file", "aubergines.png")
        await chooseMediaFile(page, "Add a file", "recipe.pdf", {
          mimeType: "application/pdf",
        })
        await page.getByRole("button", { name: "Save", exact: true }).click()
        await expect(error).toBeVisible()
      })

      await test.step("the field has the focus, its label and its error", async () => {
        const field = page.getByRole("group", { name: "Gallery" })

        await expect(field).toBeFocused()
        await expect(field).toHaveAccessibleDescription(
          /Could not upload "recipe\.pdf"/
        )
      })

      await test.step("remove the PDF and save, and the error is gone", async () => {
        await openMediaMenu(page, "recipe.pdf")
        await page.getByRole("menuitem", { name: "Remove" }).click()

        expect(await saveDocument(page)).toMatchObject({
          gallery: [expect.stringMatching(/^\d+-aubergines\.png$/)],
        })
        await expect(error).toBeHidden()
      })
    })

    test("a failed upload is tried again at the next save, without the files already uploaded", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Goulash",
        notes: "Brown the beef",
        status: "reviewed",
      })
      let uploadCount = 0
      await page.route(
        ({ pathname }) => pathname === "/admin/cms/media",
        async (route) => {
          if (route.request().method() !== "POST") {
            await route.fallback()
            return
          }

          uploadCount += 1

          // The second file fails once.
          if (uploadCount === 2) {
            await route.fulfill({
              status: 500,
              json: { message: "The storage is not available" },
            })
            return
          }

          await route.continue()
        }
      )
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("save two files, and the field names the one that failed", async () => {
        await chooseMediaFile(page, "Add a file", "beef.png")
        await chooseMediaFile(page, "Add a file", "paprika.png")
        await page.getByRole("button", { name: "Save", exact: true }).click()
        await expect(
          page.getByText(
            'Could not upload "paprika.png". The storage is not available.',
            { exact: true }
          )
        ).toBeVisible()
        expect(uploadCount).toBe(2)
      })

      await test.step("save again, and only the failed one is uploaded", async () => {
        expect(await saveDocument(page)).toMatchObject({
          gallery: [
            expect.stringMatching(/^\d+-beef\.png$/),
            expect.stringMatching(/^\d+-paprika\.png$/),
          ],
        })
        expect(uploadCount).toBe(3)
      })
    })

    test("the files of a list are saved in the order the editor gives them", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Lasagne",
        notes: "Layer the sheets",
        status: "reviewed",
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("move the last file up and the first one down", async () => {
        for (const filename of ["sheets.png", "ragu.png", "cheese.png"]) {
          await chooseMediaFile(page, "Add a file", filename)
        }

        await openMediaMenu(page, "cheese.png")
        await expect(
          page.getByRole("menuitem", { name: "Move down" })
        ).toBeDisabled()
        await page.getByRole("menuitem", { name: "Move up" }).click()
        await openMediaMenu(page, "sheets.png")
        await expect(
          page.getByRole("menuitem", { name: "Move up" })
        ).toBeDisabled()
        await page.getByRole("menuitem", { name: "Move down" }).click()
      })

      await test.step("save, and the files are in the new order", async () => {
        expect(await saveDocument(page)).toMatchObject({
          gallery: [
            expect.stringContaining("cheese.png"),
            expect.stringContaining("sheets.png"),
            expect.stringContaining("ragu.png"),
          ],
        })
      })
    })

    test("a field of one file in a block is filled, replaced and emptied", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Ravioli",
        notes: "Seal the edges",
        status: "reviewed",
        sections: [{ mostra_block_type: "image_text" }],
      })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("choose a file and save, and its id is saved in the block", async () => {
        await page.getByRole("button", { name: "Show fields" }).click()
        await chooseMediaFile(page, "Upload a file", "filling.png")

        expect(await saveDocument(page)).toMatchObject({
          sections: [{ image: expect.stringMatching(/^\d+-filling\.png$/) }],
        })
      })

      await test.step("replace it, and the new file is saved", async () => {
        await openMediaMenu(page, "filling.png")
        const [fileChooser] = await Promise.all([
          page.waitForEvent("filechooser"),
          page
            .getByRole("menuitem", { name: "Upload a different file" })
            .click(),
        ])
        await fileChooser.setFiles(buildMediaFile("butter.png"))
        await expect(page.getByText("filling.png")).toBeHidden()

        expect(await saveDocument(page)).toMatchObject({
          sections: [{ image: expect.stringMatching(/^\d+-butter\.png$/) }],
        })
      })

      await test.step("remove it, and the field is saved empty and takes a file again", async () => {
        await openMediaMenu(page, "butter.png")
        await page.getByRole("menuitem", { name: "Remove" }).click()
        await expect(
          page.getByRole("button", { name: "Upload a file" })
        ).toBeVisible()

        expect(await saveDocument(page)).toMatchObject({
          sections: [{ image: null }],
        })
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
