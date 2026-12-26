import { z } from "@medusajs/framework/zod"
import { FileMediaProvider } from "../../../src/lib/media-provider/file-media-provider"
import { TEST_CONTENT_MODULE } from "./index"
import {
  TestAccordionItem,
  TestCard,
  TestCardGrid,
  TestFooter,
  TestHero,
  TestImageText,
  TestMenuLink,
  TestPage,
  TestPost,
  TestPostAuthor,
  TestPostTag,
  TestProductPage,
  TestProductSettings,
  TestSiteSettings,
  TestText,
} from "./models"
import { buildTestEditor } from "../../../src/lib/__tests__/utils/build-test-editor"
import type { RichTextEditor } from "../../../src/lib/config/admin-shared/types/rich-text-editor"
import type { Route } from "../../../src/lib/config/admin-shared/types/route"
import type { Config } from "../../../src/lib/config/types/config"
import { ColumnPosition, MediaReference } from "../../../src/lib"
import { EditMode } from "../../../src/lib/config/admin-shared/constants/edit-mode"
import { FieldType } from "../../../src/lib/config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../src/shared/layout/constants/layout-node-type"

/** The image types a hero and a page's sharing image take. */
const IMAGE_MIME_TYPES = ["image/png", "image/jpeg"]

/** A product page's rating, from 1 (low) to 5 (high). */
const RATING_SCORE = z
  .number()
  .int()
  .min(1, "Use a score from 1 to 5")
  .max(5, "Use a score from 1 to 5")
  .nullish()

/** The collections whose routes are not at the top of Content: beside another collection, or under it. */
const PLACED_COLLECTIONS = [
  "menu_link",
  "post_author",
  "post_tag",
  "product_settings",
]

/** The child routes of a default route, by its slug. */
const CHILD_ROUTES: Record<string, Route[]> = {
  post: [
    { slug: "post_author", collections: ["post_author"] },
    { slug: "post_tag", collections: ["post_tag"] },
  ],
  product_page: [
    { slug: "product_settings", collections: ["product_settings"] },
  ],
}

/**
 * Places a default route: the site settings with their links beside them on one route, and the posts and
 * the product pages with their child routes.
 *
 * @param route - The default route of a collection.
 * @returns The route in its place.
 */
const placeRoute = (route: Route): Route => {
  if (route.slug === "site_settings") {
    return {
      ...route,
      label: "Settings",
      collections: ["site_settings", "menu_link"],
    }
  }

  const children = CHILD_ROUTES[route.slug]

  return children ? { ...route, children } : route
}

/**
 * Builds a valid config over the test models, for the unit tests and the test app alike. Its first
 * collections and blocks keep the order the tests read them by index in.
 *
 * @param editor - The editor of the `richtext` fields. The unit tests leave it out and take the test editor, and
 * the test app gives the editor of a package.
 * @returns A config a test can break.
 */
export const buildTestConfig = (
  editor: RichTextEditor = buildTestEditor()
): Config => ({
  module: TEST_CONTENT_MODULE,
  editor,
  // The post, its tags and three blocks have translatable columns, which need a base language.
  localization: { defaultLocale: "en-US" },
  admin: {
    // Two of the post's labels are translations, one in this namespace and one in Medusa's own.
    translationNs: "cms-test",
    // A function of the default, so a collection a test adds is a route of its own.
    routes: ({ defaultRoutes }) =>
      defaultRoutes
        .filter(({ slug }) => !PLACED_COLLECTIONS.includes(slug))
        .map(placeRoute),
  },
  collections: [
    {
      slug: "post",
      model: TestPost,
      // Drafts and versions on, which a collection opts into.
      drafts: true,
      labels: { singular: "Post", plural: "Posts" },
      admin: {
        useAsTitle: "title",
        table: {
          columns: [
            { field: "title" },
            { system: "mostra_status" },
            { system: "updated_at" },
          ],
          filters: ["status"],
        },
        // Every field and area in a section: the media beside the rest, the blocks in a card of their own.
        sections: [
          {
            key: "post",
            label: "Post",
            fields: [
              "title",
              "slug",
              "reading_time",
              "featured",
              "published_on",
              "layout",
              "status",
              "keywords",
              "notes",
              "body",
              "related_post_id",
              "tag_ids",
            ],
          },
          {
            key: "media",
            label: "Media",
            fields: ["cover", "gallery"],
            position: ColumnPosition.SIDE,
          },
          { key: "content", label: "Content", fields: [], areas: ["sections"] },
          {
            key: "details",
            label: "Details",
            fields: ["author_id", "excerpt", "product_ids"],
            position: ColumnPosition.SIDE,
          },
        ],
      },
      // A low relations limit, as a project may set one, so a deep block path is refused.
      store: { retrieve: { storeRelationsLimit: 4 } },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverValidation: z
            .string()
            .min(3, "Use at least 3 characters")
            .nullish(),
          serverPublishValidation: z.string(),
        },
        slug: { type: FieldType.SLUG, label: "Slug", from: "title" },
        reading_time: {
          type: FieldType.NUMBER,
          label: ({ t }) => t("post.readingTime"),
        },
        featured: {
          type: FieldType.BOOLEAN,
          label: "Featured",
          store: { filterable: true },
        },
        published_on: {
          type: FieldType.DATE,
          label: ({ t }) =>
            t("fields.publishedOn", { ns: "translation", context: "short" }),
          store: { filterable: true },
        },
        layout: {
          type: FieldType.SELECT,
          label: "Layout",
          options: [
            { value: "standard", label: "Standard" },
            { value: "wide", label: "Wide" },
          ],
          // Its column is not nullable, and the model's own default does not count.
          defaultValue: "standard",
        },
        status: {
          type: FieldType.SELECT,
          label: "Editorial status",
          options: [
            { value: "reviewed", label: "Reviewed" },
            { value: "draft", label: "First draft" },
          ],
          store: { filterable: true },
        },
        keywords: {
          type: FieldType.TEXT_LIST,
          label: "Keywords",
          store: { filterable: true },
        },
        cover: { type: FieldType.MEDIA, label: "Cover", stores: MediaReference.ID },
        gallery: {
          type: FieldType.MEDIA,
          label: "Gallery",
          stores: MediaReference.ID,
          multiple: true,
          max: 3,
          admin: { mimeTypes: ["image/png", "application/pdf"] },
        },
        notes: {
          type: FieldType.TEXTAREA,
          label: "Notes",
          serverValidation: z.string(),
          store: { hidden: true },
        },
        body: { type: FieldType.RICHTEXT, label: "Body" },
        related_post_id: {
          type: FieldType.RELATIONSHIP,
          relationTo: "post",
          label: "Related post",
          store: { filterable: true },
        },
        // The ids of the post's tags, through the `tags` manyToMany.
        tag_ids: {
          type: FieldType.RELATIONSHIP,
          relationTo: "post_tag",
          label: "Tags",
          store: { filterable: true },
        },
        // A relationship without an options hook, as the test app registers none.
        author_id: {
          type: FieldType.RELATIONSHIP,
          relationTo: "post_author",
          label: "Author",
        },
        excerpt: {
          type: FieldType.TEXTAREA,
          label: "Excerpt",
          serverValidation: z
            .string()
            .max(200, "Use at most 200 characters")
            .nullish(),
          admin: { recommendedLength: 160 },
        },
        product_ids: {
          type: FieldType.COMBOBOX,
          label: "Products",
          multiple: true,
          max: 4,
          options: { hook: "mostra:products" },
        },
      },
      areas: {
        sections: { label: "Sections", blocks: ["card_grid", "image_text"] },
      },
    },
    {
      // A dictionary without drafts: live from its creation, each save live at once.
      slug: "post_tag",
      model: TestPostTag,
      labels: { singular: "Tag", plural: "Tags" },
      admin: {
        useAsTitle: "name",
        sections: [
          { key: "tag", label: "Tag", fields: ["name"] },
          // A section of its own, so a save of the name checks no description.
          { key: "details", label: "Details", fields: ["slug", "description"] },
        ],
      },
      fields: {
        name: {
          type: FieldType.TEXT,
          label: "Name",
          serverValidation: z.string(),
        },
        slug: { type: FieldType.SLUG, label: "Slug", from: "name" },
        // A rule a publish needs, so a create without drafts shows it is checked.
        description: {
          type: FieldType.TEXT,
          label: "Description",
          serverPublishValidation: z.string(),
        },
      },
    },
    {
      // Settings held in one document, saved live.
      slug: "site_settings",
      model: TestSiteSettings,
      singleton: true,
      labels: { singular: "Site settings", plural: "Site settings" },
      admin: {
        sections: [
          { key: "main", label: "Site settings", fields: ["title"] },
          // A section of its own, with a required field the first one is saved without. A save of the
          // post alone leaves that field out.
          {
            key: "announcement",
            label: "Announcement",
            fields: ["announcement", "featured_post_id"],
          },
        ],
      },
      // A rule over both sections, whose error belongs to the first one.
      serverValidation: z
        .object({
          title: z.string().nullable(),
          announcement: z.string().nullable(),
        })
        .refine(
          ({ title, announcement }) =>
            title !== "Featured" || announcement !== null,
          { path: ["title"], message: "Write the announcement first" }
        ),
      fields: {
        // A first save of the announcement alone stores it.
        title: {
          type: FieldType.TEXT,
          label: "Title",
          defaultValue: "Our shop",
        },
        announcement: {
          type: FieldType.TEXTAREA,
          label: "Announcement",
          serverPublishValidation: z.string(),
        },
        featured_post_id: {
          type: FieldType.RELATIONSHIP,
          relationTo: "post",
          label: "Featured post",
        },
      },
    },
    {
      // A singleton with areas, edited on its page with one save, live at once.
      slug: "footer",
      model: TestFooter,
      singleton: true,
      labels: { singular: "Footer", plural: "Footer" },
      admin: {
        useAsTitle: "title",
        edit: EditMode.PAGE,
        sections: [
          {
            key: "footer",
            label: "Footer",
            fields: ["title"],
            areas: ["columns"],
          },
        ],
      },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverValidation: z.string(),
        },
      },
      areas: {
        columns: { label: "Columns", blocks: ["card"] },
      },
    },
    {
      // Rows on the site settings' route beside the singleton, without drafts, edited in a drawer.
      slug: "menu_link",
      model: TestMenuLink,
      labels: { singular: "Link", plural: "Links" },
      admin: {
        useAsTitle: "label",
        edit: EditMode.DRAWER,
        table: {
          columns: [
            { field: "label" },
            { field: "url" },
            { system: "updated_at" },
          ],
          defaultSort: { column: "label", direction: "asc" },
        },
        sections: [{ key: "link", label: "Link", fields: ["label", "url"] }],
      },
      fields: {
        // Required at every save, so a create that leaves it out passes by its default alone.
        label: {
          type: FieldType.TEXT,
          label: "Label",
          serverValidation: z.string(),
          defaultValue: "Learn more",
        },
        url: { type: FieldType.URL, label: "URL" },
      },
    },
    {
      slug: "page",
      model: TestPage,
      drafts: true,
      labels: { singular: "Page", plural: "Pages" },
      admin: {
        useAsTitle: "title",
        table: {
          columns: [
            { field: "title" },
            { field: "slug" },
            { system: "mostra_status" },
            { system: "updated_at" },
          ],
        },
        sections: [
          {
            key: "page",
            label: "Page",
            fields: [
              {
                type: LayoutNodeType.TABS,
                tabs: [
                  { label: "General", fields: ["title"] },
                  // Checked apart from the General tab: a page saves its title without a description.
                  {
                    label: "SEO",
                    validationScope: true,
                    fields: [
                      "seo_title",
                      "seo_description",
                      {
                        type: LayoutNodeType.COLLAPSIBLE,
                        label: "Sharing",
                        fields: ["og_image"],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            key: "address",
            label: "Address",
            fields: ["slug"],
            position: ColumnPosition.SIDE,
          },
          { key: "content", label: "Content", fields: [], areas: ["sections"] },
        ],
      },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverValidation: z.string(),
        },
        slug: {
          type: FieldType.SLUG,
          label: "Slug",
          from: "title",
          serverPublishValidation: z.string(),
        },
        seo_title: {
          type: FieldType.TEXT,
          label: "SEO title",
          admin: { placeholderFrom: "title" },
        },
        seo_description: {
          type: FieldType.TEXTAREA,
          label: "SEO description",
          serverValidation: z.string(),
        },
        og_image: {
          type: FieldType.MEDIA,
          label: "Sharing image",
          stores: MediaReference.ID,
          admin: { mimeTypes: IMAGE_MIME_TYPES },
        },
      },
      areas: {
        sections: {
          label: "Sections",
          blocks: ["hero", "text", "card_grid", "image_text"],
        },
      },
    },
    {
      slug: "product_page",
      model: TestProductPage,
      drafts: true,
      labels: { singular: "Product page", plural: "Product pages" },
      admin: {
        useAsTitle: "product_id",
        table: {
          columns: [
            { field: "product_id" },
            { system: "mostra_status" },
            { system: "updated_at" },
          ],
        },
        sections: [
          {
            key: "product",
            label: "Product",
            fields: [
              {
                type: LayoutNodeType.TABS,
                tabs: [
                  { label: "Product", fields: ["product_id"] },
                  {
                    label: "Specification",
                    fields: [
                      "origin",
                      {
                        type: LayoutNodeType.ROW,
                        fields: ["weight", "finish"],
                      },
                      "materials",
                      {
                        type: LayoutNodeType.GROUP,
                        label: "Ratings",
                        description: "From 1, low, to 5, high",
                        fields: [
                          {
                            type: LayoutNodeType.ROW,
                            fields: ["durability", "comfort"],
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
          { key: "content", label: "Content", fields: [], areas: ["sections"] },
        ],
      },
      fields: {
        product_id: {
          type: FieldType.COMBOBOX,
          label: "Product",
          options: { hook: "mostra:products" },
          serverValidation: z.string(),
        },
        origin: { type: FieldType.TEXT, label: "Origin" },
        weight: {
          type: FieldType.NUMBER,
          label: "Weight in grams",
          serverValidation: z.number().int().min(0).max(100000).nullish(),
        },
        finish: {
          type: FieldType.SELECT,
          label: "Finish",
          options: [
            { value: "matte", label: "Matte" },
            { value: "gloss", label: "Gloss" },
          ],
        },
        materials: { type: FieldType.TEXT_LIST, label: "Materials" },
        durability: {
          type: FieldType.NUMBER,
          label: "Durability",
          serverValidation: RATING_SCORE,
        },
        comfort: {
          type: FieldType.NUMBER,
          label: "Comfort",
          serverValidation: RATING_SCORE,
        },
      },
      areas: {
        sections: { label: "Sections", blocks: ["hero", "text"], maxRows: 4 },
      },
    },
    {
      // No `edit`: the text opens in a drawer, and the FAQ, made of blocks, on a page of its own.
      slug: "product_settings",
      model: TestProductSettings,
      singleton: true,
      labels: { singular: "Product settings", plural: "Product settings" },
      admin: {
        sections: [
          {
            key: "shipping_returns",
            label: "Shipping and returns",
            fields: ["shipping_returns"],
          },
          { key: "faq", label: "FAQ", fields: [], areas: ["faq"] },
        ],
      },
      fields: {
        shipping_returns: {
          type: FieldType.RICHTEXT,
          label: "Shipping and returns",
          serverValidation: z.looseObject({}),
        },
      },
      areas: {
        faq: { label: "FAQ", blocks: ["accordion_item"], minRows: 1 },
      },
    },
    {
      slug: "post_author",
      model: TestPostAuthor,
      labels: { singular: "Author", plural: "Authors" },
      admin: {
        useAsTitle: "name",
        edit: EditMode.DRAWER,
        table: {
          columns: [
            { field: "name" },
            { field: "role" },
            { system: "updated_at" },
          ],
          defaultSort: { column: "name", direction: "asc" },
        },
        sections: [
          { key: "author", label: "Author", fields: ["name", "role", "bio"] },
        ],
      },
      fields: {
        name: {
          type: FieldType.TEXT,
          label: "Name",
          serverValidation: z.string(),
        },
        role: {
          type: FieldType.TEXT,
          label: "Role",
          admin: { description: "What the author does, such as Editor" },
        },
        bio: { type: FieldType.TEXTAREA, label: "Bio" },
      },
    },
  ],
  blocks: [
    {
      slug: "card_grid",
      model: TestCardGrid,
      labels: { singular: "Card grid", plural: "Card grids" },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverPublishValidation: z.string(),
        },
      },
      areas: {
        items: { label: "Items", blocks: ["card", "card_grid"] },
      },
    },
    {
      slug: "image_text",
      model: TestImageText,
      labels: { singular: "Image with text", plural: "Images with text" },
      fields: {
        body: { type: FieldType.RICHTEXT, label: "Body" },
        image: { type: FieldType.MEDIA, label: "Image", stores: MediaReference.ID },
      },
    },
    {
      slug: "card",
      model: TestCard,
      labels: { singular: "Card", plural: "Cards" },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverPublishValidation: z.string(),
        },
        block_type: { type: FieldType.TEXT, label: "Own block type" },
      },
    },
    {
      slug: "hero",
      model: TestHero,
      labels: { singular: "Hero", plural: "Heroes" },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Title",
          serverPublishValidation: z.string(),
        },
        subtitle: { type: FieldType.TEXTAREA, label: "Subtitle" },
        image: {
          type: FieldType.MEDIA,
          label: "Image",
          stores: MediaReference.ID,
          admin: { mimeTypes: IMAGE_MIME_TYPES },
        },
        cta_label: { type: FieldType.TEXT, label: "Button label" },
        cta_href: { type: FieldType.URL, label: "Button link" },
      },
    },
    {
      slug: "text",
      model: TestText,
      labels: { singular: "Text", plural: "Texts" },
      fields: {
        title: { type: FieldType.TEXT, label: "Title" },
        body: { type: FieldType.RICHTEXT, label: "Body" },
      },
    },
    {
      slug: "accordion_item",
      model: TestAccordionItem,
      labels: { singular: "Question", plural: "Questions" },
      fields: {
        title: {
          type: FieldType.TEXT,
          label: "Question",
          serverPublishValidation: z.string(),
        },
        body: { type: FieldType.RICHTEXT, label: "Answer" },
      },
    },
  ],
  media: { provider: { resolve: FileMediaProvider } },
})
