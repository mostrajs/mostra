import { prepareLayoutTexts } from "../prepare-layout-texts"
import type { ConfigText } from "../../../config/admin-shared/types/text"
import type { LayoutSectionConfig } from "../../../config/admin-shared/types/layout"
import { ColumnPosition } from "../../../../shared/layout/constants/column-position"
import { LayoutNodeType } from "../../../../shared/layout/constants/layout-node-type"

/**
 * Builds a text of the config that names a key of the config's namespace.
 *
 * @param key - The key.
 * @returns The text's function.
 */
const textOf =
  (key: string): ConfigText =>
  ({ t }) =>
    t(key)

/**
 * Builds a translation of the test namespace, as the walk prepares it.
 *
 * @param key - The key.
 * @returns The translation.
 */
const buildTranslation = (key: string) => ({
  type: "translation",
  key,
  ns: "cms-test",
})

describe("prepareLayoutTexts", () => {
  it("prepares every node's label and description at any depth, and keeps names, rows and other keys", () => {
    const sections: LayoutSectionConfig[] = [
      {
        key: "main",
        label: textOf("main"),
        description: "Plain",
        position: ColumnPosition.SIDE,
        areas: ["sections"],
        fields: [
          "title",
          { type: LayoutNodeType.ROW, fields: ["title", "slug"] },
          {
            type: LayoutNodeType.TABS,
            tabs: [
              {
                label: textOf("tab"),
                description: textOf("tabHint"),
                fields: [
                  {
                    type: LayoutNodeType.COLLAPSIBLE,
                    label: textOf("more"),
                    description: textOf("moreHint"),
                    initCollapsed: true,
                    fields: [
                      {
                        type: LayoutNodeType.GROUP,
                        label: textOf("group"),
                        description: textOf("groupHint"),
                        fields: [
                          {
                            type: LayoutNodeType.COMPONENT,
                            component: "box",
                            fields: ["title"],
                            label: textOf("box"),
                            description: textOf("boxHint"),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              { label: "Other", fields: ["slug"] },
            ],
          },
        ],
      },
    ]

    expect(prepareLayoutTexts(sections, "cms-test", "collection")).toEqual([
      {
        key: "main",
        label: buildTranslation("main"),
        description: "Plain",
        position: ColumnPosition.SIDE,
        areas: ["sections"],
        fields: [
          "title",
          { type: LayoutNodeType.ROW, fields: ["title", "slug"] },
          {
            type: LayoutNodeType.TABS,
            tabs: [
              {
                label: buildTranslation("tab"),
                description: buildTranslation("tabHint"),
                fields: [
                  {
                    type: LayoutNodeType.COLLAPSIBLE,
                    label: buildTranslation("more"),
                    description: buildTranslation("moreHint"),
                    initCollapsed: true,
                    fields: [
                      {
                        type: LayoutNodeType.GROUP,
                        label: buildTranslation("group"),
                        description: buildTranslation("groupHint"),
                        fields: [
                          {
                            type: LayoutNodeType.COMPONENT,
                            component: "box",
                            fields: ["title"],
                            label: buildTranslation("box"),
                            description: buildTranslation("boxHint"),
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
              { label: "Other", fields: ["slug"] },
            ],
          },
        ],
      },
    ])
  })

  it("gives a JS config's missing lists back empty, for the section checks to refuse", () => {
    const sections = [
      {
        label: "Main",
        fields: [
          { type: LayoutNodeType.TABS },
          { type: LayoutNodeType.GROUP, label: "Group" },
        ],
      },
    ] as unknown as LayoutSectionConfig[]

    expect(prepareLayoutTexts(sections, undefined, "collection")).toEqual([
      {
        label: "Main",
        fields: [
          { type: LayoutNodeType.TABS, tabs: [] },
          { type: LayoutNodeType.GROUP, label: "Group", fields: [] },
        ],
      },
    ])
  })

  it("names a node's place when its text is refused", () => {
    const sections: LayoutSectionConfig[] = [
      {
        key: "main",
        label: "Main",
        fields: [
          {
            type: LayoutNodeType.TABS,
            tabs: [
              { label: "One", fields: ["title"] },
              { label: textOf("two"), fields: ["slug"] },
            ],
          },
        ],
      },
    ]

    expect(() =>
      prepareLayoutTexts(sections, undefined, 'collection "page"')
    ).toThrow(
      'collection "page": admin section 1: tab 2 label: the translation "two" names no namespace'
    )
  })
})
