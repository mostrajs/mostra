import { defineConfig } from "../define-config"
import type { Config } from "../types/config"
import type {
  CollectionConfig,
  FieldConfig,
  MediaProviderClass,
  Route,
} from "../admin-shared"
import {
  ActionType,
  EditMode,
  FieldType,
  ValidationScopeMode,
} from "../admin-shared"
import { ColumnPosition } from "../../../shared/layout/constants/column-position"
import { LayoutNodeType } from "../../../shared/layout/constants/layout-node-type"
import { MediaReference } from "../../../shared/media/constants/media-reference"

/** The parts of a collection that take a value of a closed set. */
type CollectionValues = Pick<
  CollectionConfig,
  "fields" | "validationScope" | "admin"
>

describe("defineConfig", () => {
  it("returns the config it was given", () => {
    const config: Config = {
      module: "test",
      collections: [],
      blocks: [],
    }

    expect(defineConfig(config)).toBe(config)
  })

  // The typecheck is the test: it refuses a text or a member that a type of the config does not take.
  it("takes a value of a closed set as a text and as a member of its enum", () => {
    const withTexts: CollectionValues = {
      fields: {
        title: { type: "text", label: "Title" },
        cover: { type: "media", label: "Cover", stores: "id" },
      },
      validationScope: "document",
      admin: {
        edit: "page",
        actions: [{ type: "create" }],
        sections: [
          {
            key: "content",
            fields: [{ type: "row", fields: ["title", "cover"] }],
            position: "side",
            edit: "drawer",
          },
        ],
      },
    }
    const withMembers: CollectionValues = {
      fields: {
        title: { type: FieldType.TEXT, label: "Title" },
        cover: {
          type: FieldType.MEDIA,
          label: "Cover",
          stores: MediaReference.ID,
        },
      },
      validationScope: ValidationScopeMode.DOCUMENT,
      admin: {
        edit: EditMode.PAGE,
        actions: [{ type: ActionType.CREATE }],
        sections: [
          {
            key: "content",
            fields: [{ type: LayoutNodeType.ROW, fields: ["title", "cover"] }],
            position: ColumnPosition.SIDE,
            edit: EditMode.DRAWER,
          },
        ],
      },
    }
    const routeCollections: Route["collections"] = [
      { collection: "page", position: "side" },
      { collection: "post", position: ColumnPosition.SIDE },
    ]
    const providerStores: MediaProviderClass["stores"] = [
      "id",
      MediaReference.URL,
    ]

    expect(withTexts).toEqual(withMembers)
    expect(routeCollections).toHaveLength(2)
    expect(providerStores).toEqual(["id", "url"])
  })

  it("refuses a text outside the set", () => {
    // @ts-expect-error The set has no `txt`.
    const field: FieldConfig = { type: "txt", label: "Title" }

    expect(Object.values<string>(FieldType)).not.toContain(field.type)
  })
})
