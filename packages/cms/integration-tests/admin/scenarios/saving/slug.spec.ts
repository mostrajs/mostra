import { expect, test } from "@playwright/test"
import { createDocument } from "../../utils/api/create-document"
import { saveDocument } from "../../utils/page/save-document"

test.describe(
  "a slug",
  {
    annotation: {
      type: "spec",
      description: "sub-section-edit-mode, E14 and E15",
    },
  },
  () => {
    test("an emptied slug follows the new title and is saved with it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Soup",
        notes: "Simmer",
        status: "reviewed",
      })
      const slug = page.getByRole("textbox", { name: /^Slug/ })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("unlock the slug and empty it", async () => {
        await expect(slug).toHaveValue("soup")
        await page.getByRole("button", { name: "Unlock" }).click()
        await slug.fill("")
      })

      await test.step("type a new title, and the slug follows it", async () => {
        await page.getByRole("textbox", { name: /^Title/ }).fill("Tomato soup")
        await expect(slug).toHaveValue("tomato-soup")
      })

      await test.step("save both", async () => {
        expect(await saveDocument(page)).toMatchObject({
          title: "Tomato soup",
          slug: "tomato-soup",
        })
      })
    })

    test("a group with validationScope is saved empty, though its slug is filled again", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post_tag", {
        name: "Vegan",
        description: "Dishes without meat",
      })
      const slug = page.getByRole("textbox", { name: /^Slug/ })
      const description = page.getByRole("textbox", { name: /^Description/ })
      await page.goto(`/app/cms/post_tag/post_tag/${id}`)

      await test.step("empty the slug and the required description", async () => {
        await expect(slug).toHaveValue("vegan")
        await page.getByRole("button", { name: "Unlock" }).click()
        await slug.fill("")
        await description.fill("")
      })

      await test.step("save both empty", async () => {
        expect(await saveDocument(page)).toEqual({
          slug: null,
          description: null,
          mostra_base_version: null,
        })
      })

      await test.step("the slug is built from the name again, and the description is empty", async () => {
        await expect(slug).toHaveValue("vegan")
        await page.reload()
        await expect(slug).toHaveValue("vegan")
        await expect(description).toHaveValue("")
      })
    })

    test("a slug changed alone is saved without the fields beside it", async ({
      page,
    }) => {
      const { id } = await createDocument(page.request, "post", {
        title: "Moussaka",
        notes: "Salt the aubergines",
        status: "reviewed",
      })
      const slug = page.getByRole("textbox", { name: /^Slug/ })
      await page.goto(`/app/cms/post/post/${id}`)

      await test.step("unlock the slug and change it", async () => {
        await expect(slug).toHaveValue("moussaka")
        await page.getByRole("button", { name: "Unlock" }).click()
        await slug.fill("greek-moussaka")
      })

      await test.step("save the slug alone", async () => {
        expect(await saveDocument(page)).toEqual({
          slug: "greek-moussaka",
          mostra_base_version: 1,
        })
      })
    })
  }
)
