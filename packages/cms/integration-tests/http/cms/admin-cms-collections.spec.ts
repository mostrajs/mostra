import { medusaIntegrationTestRunner } from "@medusajs/test-utils"
import { ColumnPosition } from "../../../src/shared/layout/constants/column-position"
import { listCmsCollectionsWorkflow } from "../../../src/workflows/cms/workflows/list-cms-collections"
import { TEST_CONTENT_MODULE } from "../../modules/test-content"
import type TestContentModuleService from "../../modules/test-content/service"
import { createAdminHeaders } from "../../utils/admin"
import { updateStoreLocales } from "../../utils/store"
import { updateTranslationSettings } from "../../utils/translations"
import { ActionType } from "../../../src/lib/config/admin-shared/constants/action-type"
import { EditMode } from "../../../src/lib/config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../src/lib/config/admin-shared/constants/field-type"

jest.setTimeout(60 * 1000)

/** The post's labels as the test config gives them: two translations beside a plain text. */
const EXPECTED_LABELS = {
  title: "Title",
  reading_time: {
    type: "translation",
    key: "post.readingTime",
    ns: "cms-test",
  },
  published_on: {
    type: "translation",
    key: "fields.publishedOn",
    ns: "translation",
    options: { context: "short" },
  },
}

/**
 * Picks the labels of the post's fields the test config translates.
 *
 * @param fields - The post's fields, as the list answers them.
 * @returns Per field name, its label.
 */
const pickExpectedLabels = (fields: { name: string; label: unknown }[]) =>
  Object.fromEntries(
    fields
      .filter(({ name }) => name in EXPECTED_LABELS)
      .map(({ name, label }) => [name, label])
  )

/**
 * `GET /admin/cms/collections` and `listCmsCollectionsWorkflow`: the post collection with its fields,
 * its count of live documents, the fields an editor may translate by Medusa's translation settings, the
 * store's locales, and the admin session the route needs.
 *
 * Manual: needs the test database (`yarn test:db:up`). Run with `yarn test:integration:http`.
 */
medusaIntegrationTestRunner({
  testSuite: ({ api, getContainer }) => {
    describe("listCmsCollectionsWorkflow", () => {
      it("counts the live posts and leaves a soft-deleted one out", async () => {
        const content =
          getContainer().resolve<TestContentModuleService>(TEST_CONTENT_MODULE)
        const [, removed] = await content.createTestPosts([
          { notes: "Simmer" },
          { notes: "Bake" },
        ])

        await content.softDeleteTestPosts([removed.id])

        const { result } =
          await listCmsCollectionsWorkflow(getContainer()).run()

        expect(
          result.collections.find(({ slug }) => slug === "post")?.count
        ).toBe(1)
      })

      it("answers a text as a string, or as a translation for the Admin", async () => {
        const { result } =
          await listCmsCollectionsWorkflow(getContainer()).run()
        const post = result.collections.find(({ slug }) => slug === "post")

        expect(pickExpectedLabels(post!.fields)).toEqual(EXPECTED_LABELS)
        expect(result).not.toHaveProperty("translation_ns")
      })
    })

    describe("GET /admin/cms/collections", () => {
      it("returns the post collection with its fields and no service key", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const post = response.data.collections.find(
          ({ slug }: { slug: string }) => slug === "post"
        )

        expect(response.status).toBe(200)
        expect(post).toMatchObject({
          labels: { singular: "Post", plural: "Posts" },
          inStore: true,
          count: 0,
        })
        expect(post.fields.map(({ name }: { name: string }) => name)).toEqual(
          expect.arrayContaining(["title", "slug", "notes"])
        )
        expect(post).not.toHaveProperty("key")
      })

      it("marks a singleton and leaves a list collection unmarked", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const isSingleton = (slug: string) =>
          response.data.collections.find(
            (collection: { slug: string }) => collection.slug === slug
          )?.singleton

        expect(isSingleton("site_settings")).toBe(true)
        expect(isSingleton("post")).toBe(false)
      })

      it("returns each collection's header actions, a singleton's none", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const findActions = (slug: string) =>
          response.data.collections.find(
            (collection: { slug: string }) => collection.slug === slug
          )?.admin.actions

        expect(findActions("post")).toEqual([
          { type: ActionType.ROUTE, route: "post_author" },
          { type: ActionType.ROUTE, route: "post_tag" },
          { type: ActionType.CREATE },
        ])
        expect(findActions("site_settings")).toEqual([])
      })

      it("returns the routes in the tree's order, the site settings and their links on one route, and each collection's route", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const findAdmin = (slug: string) =>
          response.data.collections.find(
            (collection: { slug: string }) => collection.slug === slug
          )?.admin

        expect(
          response.data.routes.map(
            ({
              slug,
              label,
              collections,
            }: {
              slug: string
              label: string
              collections: { collection: string; key: string }[]
            }) => ({ slug, label, collections })
          )
        ).toEqual([
          {
            slug: "post",
            label: "Posts",
            collections: [
              expect.objectContaining({ collection: "post", key: "post" }),
            ],
          },
          {
            slug: "post_author",
            label: "Authors",
            collections: [
              expect.objectContaining({
                collection: "post_author",
                key: "post_author",
              }),
            ],
          },
          {
            slug: "post_tag",
            label: "Tags",
            collections: [
              expect.objectContaining({
                collection: "post_tag",
                key: "post_tag",
              }),
            ],
          },
          {
            slug: "site_settings",
            label: "Settings",
            collections: [
              { collection: "site_settings", key: "site_settings" },
              {
                collection: "menu_link",
                key: "menu_link",
                position: ColumnPosition.MAIN,
                table: {
                  columns: [
                    { field: "label" },
                    { field: "url" },
                    { system: "updated_at" },
                  ],
                  defaultSort: { column: "label", direction: "asc" },
                },
              },
            ],
          },
          {
            slug: "footer",
            label: "Footer",
            collections: [{ collection: "footer", key: "footer" }],
          },
          {
            slug: "page",
            label: "Pages",
            collections: [
              expect.objectContaining({ collection: "page", key: "page" }),
            ],
          },
          {
            slug: "product_page",
            label: "Product pages",
            collections: [
              expect.objectContaining({
                collection: "product_page",
                key: "product_page",
              }),
            ],
          },
          {
            slug: "product_settings",
            label: "Product settings",
            collections: [
              { collection: "product_settings", key: "product_settings" },
            ],
          },
        ])
        expect(findAdmin("site_settings")).toMatchObject({
          route: "site_settings",
          sections: [
            {
              key: "main",
              position: ColumnPosition.MAIN,
              edit: EditMode.DRAWER,
              sharesPage: false,
            },
            {
              key: "announcement",
              position: ColumnPosition.MAIN,
              edit: EditMode.DRAWER,
              sharesPage: false,
            },
          ],
        })
        expect(
          response.data.collections.find(
            ({ slug }: { slug: string }) => slug === "site_settings"
          ).validationScopes
        ).toEqual([
          { names: ["title"] },
          { names: ["announcement", "featured_post_id"] },
        ])
        expect(findAdmin("site_settings").sections[0]).not.toHaveProperty(
          "type"
        )
        expect(findAdmin("menu_link")).toMatchObject({ route: "site_settings" })
        expect(findAdmin("menu_link")).not.toHaveProperty("node")
        expect(findAdmin("post")).toMatchObject({ route: "post" })
      })

      it("returns the post's areas with every block type they reach, a block's areas and maxDepth included", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const post = response.data.collections.find(
          ({ slug }: { slug: string }) => slug === "post"
        )

        expect(post.areas).toEqual([
          {
            name: "sections",
            label: "Sections",
            blocks: ["card_grid", "image_text"],
          },
        ])
        expect(post.blocks.map(({ slug }: { slug: string }) => slug)).toEqual([
          "card_grid",
          "image_text",
          "card",
        ])
        expect(post.blocks[0].areas).toEqual([
          { name: "items", label: "Items", blocks: ["card", "card_grid"] },
        ])
        expect(post.maxDepth).toBe(4)
        expect(post).not.toHaveProperty("areaLink")
      })

      it("returns what the media picker needs of FileMediaProvider, and the texts as strings or translations", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const post = response.data.collections.find(
          ({ slug }: { slug: string }) => slug === "post"
        )

        expect(response.data.media_provider).toEqual({
          searchable: false,
          maxFileSize: 10 * 1024 * 1024,
        })
        expect(pickExpectedLabels(post.fields)).toEqual(EXPECTED_LABELS)
        expect(response.data).not.toHaveProperty("translation_ns")
        expect(
          post.fields.find(({ name }: { name: string }) => name === "gallery")
        ).toMatchObject({
          kind: FieldType.MEDIA,
          stores: "id",
          mimeTypes: ["image/png", "application/pdf"],
          multiple: true,
          max: 3,
        })
      })

      it("returns a rich text field's editor and its resolved settings, without the editor's functions", async () => {
        const headers = await createAdminHeaders(getContainer())
        const response = await api.get("/admin/cms/collections", headers)
        const post = response.data.collections.find(
          ({ slug }: { slug: string }) => slug === "post"
        )
        const body = post.blocks
          .find(({ slug }: { slug: string }) => slug === "image_text")
          .fields.find(({ name }: { name: string }) => name === "body")

        expect(body.editor).toBe("lexical")
        expect(body.editorSettings.features).toEqual([
          { key: "bold", props: {} },
          { key: "italic", props: {} },
          { key: "underline", props: {} },
          { key: "strikethrough", props: {} },
          { key: "inlineCode", props: {} },
          { key: "subscript", props: {} },
          { key: "superscript", props: {} },
          {
            key: "heading",
            props: { enabledHeadingSizes: ["h2", "h3", "h4"] },
          },
          { key: "unorderedList", props: {} },
          { key: "orderedList", props: {} },
          { key: "blockquote", props: {} },
          {
            key: "link",
            props: {
              linkPolicy: {
                protocols: ["http", "https", "mailto", "tel"],
                relative: true,
              },
            },
          },
          { key: "markdownShortcuts", props: {} },
          { key: "fullScreen", props: {} },
          { key: "dragHandle", props: {} },
        ])
        expect(body).not.toHaveProperty("format")
        expect(body).not.toHaveProperty("features")
      })

      it("refuses a request without an admin session", async () => {
        const { response } = await api
          .get("/admin/cms/collections")
          .catch((error: { response: unknown }) => error)

        expect(response.status).toBe(401)
      })
    })

    describe("translatable fields and the store's locales", () => {
      /**
       * Reads the post's field and the card's field of the list, and its localization.
       *
       * @returns Whether the post's title and the card's title are translatable, and the localization.
       */
      const describeTranslatable = async () => {
        const { result } =
          await listCmsCollectionsWorkflow(getContainer()).run()
        const post = result.collections.find(({ slug }) => slug === "post")!
        const card = post.blocks.find(({ slug }) => slug === "card")!

        return {
          postTitle: post.fields.find(({ name }) => name === "title")!
            .translatable,
          postSlug: post.fields.find(({ name }) => name === "slug")!
            .translatable,
          cardTitle: card.fields.find(({ name }) => name === "title")!
            .translatable,
          localization: result.localization,
        }
      }

      it("marks a field translatable when its column is and Medusa's settings list it", async () => {
        const read = await describeTranslatable()

        expect(read.postTitle).toBe(true)
        expect(read.postSlug).toBe(false)
        expect(read.cardTitle).toBe(true)
      })

      it("leaves a field out that the settings no longer list, as one marked after the first start", async () => {
        await updateTranslationSettings(getContainer(), "test_post", {
          fields: [],
        })

        const read = await describeTranslatable()

        expect(read.postTitle).toBe(false)
        expect(read.cardTitle).toBe(true)
      })

      it("marks no field of a model turned off in the settings", async () => {
        await updateTranslationSettings(getContainer(), "test_card", {
          is_active: false,
        })

        const read = await describeTranslatable()

        expect(read.cardTitle).toBe(false)
        expect(read.postTitle).toBe(true)
      })

      it("answers every locale of the store, the base language included", async () => {
        await updateStoreLocales(getContainer(), [])
        const none = await describeTranslatable()

        await updateStoreLocales(getContainer(), ["en-US"])
        const base = await describeTranslatable()

        await updateStoreLocales(getContainer(), ["en-US", "de-DE", "pl-PL"])
        const two = await describeTranslatable()

        expect(none.localization).toEqual({
          defaultLocale: "en-US",
          locales: [],
        })
        expect(base.localization).toEqual({
          defaultLocale: "en-US",
          locales: ["en-US"],
        })
        expect(two.localization).toEqual({
          defaultLocale: "en-US",
          locales: ["en-US", "de-DE", "pl-PL"],
        })
      })

      it("answers the base language even when the store does not list it", async () => {
        await updateStoreLocales(getContainer(), ["de-DE"])

        const read = await describeTranslatable()

        expect(read.localization).toEqual({
          defaultLocale: "en-US",
          locales: ["de-DE"],
        })
      })

      it("answers the localization on the route", async () => {
        await updateStoreLocales(getContainer(), ["en-US", "de-DE"])
        const headers = await createAdminHeaders(getContainer())

        const response = await api.get("/admin/cms/collections", headers)

        expect(response.data.localization).toEqual({
          defaultLocale: "en-US",
          locales: ["en-US", "de-DE"],
        })
      })
    })
  },
})
