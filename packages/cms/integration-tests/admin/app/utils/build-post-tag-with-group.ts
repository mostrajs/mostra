import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/**
 * Puts the tag's slug and its required description in a group that is a validation scope of its own.
 *
 * @param postTag - The tag's config.
 * @returns The config with the group.
 */
export const buildPostTagWithGroup = (
  postTag: CollectionConfig
): CollectionConfig => ({
  ...postTag,
  admin: {
    ...postTag.admin,
    sections: [
      { key: "tag", label: "Tag", fields: ["name"] },
      {
        key: "details",
        label: "Details",
        fields: [
          {
            type: "group",
            label: "Listing",
            validationScope: true,
            fields: ["slug", "description"],
          },
        ],
      },
    ],
  },
})
