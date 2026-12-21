import { z } from "@medusajs/framework/zod"
import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/** The post's fields outside its first tab. */
const OTHER_TABS_FIELDS = ["notes", "reading_time", "layout", "status"]

/**
 * Lays the post's first section out in three tabs. **Basics** is a plain tab, and **Notes** has a required
 * field. **Editorial** is a validation scope of its own with an optional field, a select with a default and a
 * required select. Its cover is a combobox, in the section beside them, and its keywords are one of several
 * values.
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
              type: "tabs",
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
                  fields: ["reading_time", "layout", "status"],
                },
              ],
            },
          ],
        },
        ...sections,
      ],
    },
    fields: {
      ...post.fields,
      reading_time: { type: "number", label: "Reading time" },
      status: {
        type: "select",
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
        type: "combobox",
        label: "Topic",
        options: [
          { value: "news", label: "News" },
          { value: "guides", label: "Guides" },
        ],
      },
      keywords: {
        type: "combobox",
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
