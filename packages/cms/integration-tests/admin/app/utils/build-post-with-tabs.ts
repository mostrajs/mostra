import { z } from "@medusajs/framework/zod"
import { lexicalEditor, MarkdownViewFeature } from "@mostrajs/rich-text-lexical"
import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"
import { FieldType } from "../../../../src/lib/config/admin-shared/constants/field-type"
import { LayoutNodeType } from "../../../../src/shared/layout/constants/layout-node-type"
import { TEST_FIELD_COMPONENT } from "../constants/extensions"

/** The post's fields outside its first tab. */
const OTHER_TABS_FIELDS = ["notes", "reading_time", "layout", "status"]

/** The fields of the post's details, its products in a component of the host. */
const DETAILS_FIELDS = [
  "author_id",
  "excerpt",
  {
    type: LayoutNodeType.COMPONENT as const,
    component: TEST_FIELD_COMPONENT,
    fields: ["product_ids"],
  },
  "audiences",
]

/**
 * Lays the post's first section out in three tabs. **Basics** is a plain tab, and **Notes** has a required
 * field. **Editorial** is a validation scope of its own with an optional field, a select with a default and a
 * required select, the two selects in a row. Its cover is a combobox, in the section beside them, and its keywords are one of several
 * values. Its body has the Markdown view, which is off by default. A component of the host edits its products,
 * a list, in the section of its details, beside a list of texts.
 *
 * @param post - The post's config.
 * @returns The config with the tabs.
 */
export const buildPostWithTabs = (post: CollectionConfig): CollectionConfig => {
  const [section, ...sections] = post.admin!.sections!

  return {
    ...post,
    admin: {
      ...post.admin,
      sections: [
        {
          ...section,
          fields: [
            {
              type: LayoutNodeType.TABS,
              tabs: [
                {
                  label: "Basics",
                  fields: (section.fields as string[]).filter(
                    (name) => !OTHER_TABS_FIELDS.includes(name)
                  ),
                },
                { label: "Notes", fields: ["notes"] },
                {
                  label: "Editorial",
                  validationScope: true,
                  fields: [
                    "reading_time",
                    { type: LayoutNodeType.ROW, fields: ["layout", "status"] },
                  ],
                },
              ],
            },
          ],
        },
        ...sections.map((otherSection) =>
          otherSection.key === "details"
            ? { ...otherSection, fields: DETAILS_FIELDS }
            : otherSection
        ),
      ],
    },
    fields: {
      ...post.fields,
      body: {
        type: FieldType.RICHTEXT,
        label: "Body",
        editor: lexicalEditor({
          features: ({ defaultFeatures }) => [
            ...defaultFeatures,
            MarkdownViewFeature(),
          ],
        }),
      },
      audiences: { type: FieldType.TEXT_LIST, label: "Readers" },
      reading_time: { type: FieldType.NUMBER, label: "Reading time" },
      status: {
        type: FieldType.SELECT,
        label: "Editorial status",
        options: [
          { value: "reviewed", label: "Reviewed" },
          { value: "draft", label: "First draft" },
        ],
        admin: { clearable: true },
        serverValidation: z.string(),
      },
      // The shared config lists no field for the post's own combobox columns, so these take two that no
      // scenario uses.
      cover: {
        type: FieldType.COMBOBOX,
        label: "Topic",
        options: [
          { value: "news", label: "News" },
          { value: "guides", label: "Guides" },
        ],
      },
      keywords: {
        type: FieldType.COMBOBOX,
        label: "Audience",
        multiple: true,
        options: [
          { value: "beginners", label: "Beginners" },
          { value: "experts", label: "Experts" },
        ],
      },
    },
  }
}
