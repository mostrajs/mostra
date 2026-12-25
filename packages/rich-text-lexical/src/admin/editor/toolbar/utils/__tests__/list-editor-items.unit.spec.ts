import { DEFAULT_FEATURES } from "../../../../../../../../../shared/rich-text/features/constants/default-features"
import { FEATURE_DEFINITIONS } from "../../../../../../../../../shared/rich-text/features/feature-definitions"
import type { ResolvedRichTextFeature } from "../../../../../../../../../shared/rich-text/types/feature"
import type { EditorItemContext } from "../../../types/editor-item"
import type { SelectionState } from "../../../types/selection-state"
import type { TextFormatKey } from "../../../types/text-format"
import { listEditorItems } from "../list-editor-items"
import { RichTextListType } from "../../../../../../../../../shared/rich-text/constants/list-type"

/**
 * Builds the formats of text with the given ones.
 *
 * @param keys - The format features whose formats the text has.
 * @returns Per format feature, whether the text has its format.
 */
const buildFormats = (...keys: TextFormatKey[]): SelectionState["formats"] =>
  Object.fromEntries(
    Object.values(FEATURE_DEFINITIONS).flatMap(({ key, textFormat }) =>
      textFormat ? [[key, keys.includes(key as TextFormatKey)]] : []
    )
  ) as SelectionState["formats"]

/** A caret in a paragraph with no format, list or link. */
const NO_FORMAT_SELECTION: SelectionState = {
  formats: buildFormats(),
  block: "paragraph",
  listType: null,
  link: null,
  isCollapsed: true,
}

/**
 * Builds what decides whether an item shows.
 *
 * @param features - The field's features; none when left out.
 * @param selection - What the selection holds; a plain caret when left out.
 * @returns The context.
 */
const buildContext = (
  features: readonly ResolvedRichTextFeature[] = [],
  selection: Partial<SelectionState> = {}
): EditorItemContext => ({
  settings: { features },
  selection: { ...NO_FORMAT_SELECTION, ...selection },
  view: "richText",
})

/** Every built-in feature: the defaults, the horizontal rule and the Markdown view. */
const EVERY_FEATURE: ResolvedRichTextFeature[] = [
  ...DEFAULT_FEATURES,
  { key: "horizontalRule", props: {} },
  { key: "markdownView", props: {} },
]

/**
 * Tells whether an item shows for a field and a selection.
 *
 * @param key - The item's key.
 * @param features - The field's features; none when left out.
 * @param selection - What the selection holds; a plain caret when left out.
 * @returns Whether `listEditorItems` lists the item.
 */
const isShown = (
  key: string,
  features: readonly ResolvedRichTextFeature[] = [],
  selection: Partial<SelectionState> = {}
): boolean =>
  listEditorItems(buildContext(features, selection)).some(
    (item) => item.key === key
  )

describe("listEditorItems", () => {
  it("lists the toolbar's items in their order, the text formats and the lists each in a group", () => {
    const toolbar = listEditorItems(buildContext(EVERY_FEATURE)).filter(
      ({ placement }) => placement === "toolbar"
    )

    expect(toolbar.map(({ key, group }) => [key, group])).toEqual([
      ["history", undefined],
      ["blockType", undefined],
      ["bold", "format"],
      ["italic", "format"],
      ["underline", "format"],
      ["strikethrough", "format"],
      ["inlineCode", "format"],
      ["subscript", "format"],
      ["superscript", "format"],
      ["unorderedList", "list"],
      ["orderedList", "list"],
      ["horizontalRule", undefined],
      ["link", undefined],
      ["fullScreen", undefined],
    ])
  })

  it("lists the same order whatever the field's order of its features", () => {
    const keys = listEditorItems(
      buildContext([...DEFAULT_FEATURES].reverse())
    ).map(({ key }) => key)

    expect(keys).toEqual(
      listEditorItems(buildContext(DEFAULT_FEATURES)).map(({ key }) => key)
    )
  })

  it("holds an item for every feature that adds a text format", () => {
    const formatKeys = Object.values(FEATURE_DEFINITIONS)
      .filter(({ textFormat }) => textFormat !== undefined)
      .map(({ key }) => key)
    const formatItemKeys = listEditorItems(buildContext(EVERY_FEATURE))
      .filter(({ group }) => group === "format")
      .map(({ key }) => key)

    expect(formatItemKeys.sort()).toEqual(formatKeys.sort())
  })

  it("holds the Markdown view's item alone in the Actions menu", () => {
    const actionItemKeys = listEditorItems(buildContext(EVERY_FEATURE))
      .filter(({ placement }) => placement === "actions")
      .map(({ key }) => key)

    expect(actionItemKeys).toEqual(["markdownView"])
  })

  it("gives every item a key of its own", () => {
    const keys = listEditorItems(buildContext(EVERY_FEATURE)).map(
      ({ key }) => key
    )

    expect(new Set(keys).size).toBe(keys.length)
  })

  it("lists only undo and redo for a field without features", () => {
    expect(listEditorItems(buildContext()).map(({ key }) => key)).toEqual([
      "history",
    ])
  })

  it("shows a format's button with its feature, or over text that has the format", () => {
    expect(isShown("underline")).toBe(false)
    expect(isShown("underline", [{ key: "underline", props: {} }])).toBe(true)
    expect(
      isShown("underline", [], { formats: buildFormats("underline") })
    ).toBe(true)
  })

  it("shows a list's button with its feature, or inside its list", () => {
    expect(
      isShown("orderedList", [], { listType: RichTextListType.BULLET })
    ).toBe(false)
    expect(isShown("orderedList", [{ key: "orderedList", props: {} }])).toBe(
      true
    )
    expect(
      isShown("orderedList", [], { listType: RichTextListType.NUMBER })
    ).toBe(true)
  })

  it("shows the link button with links, or inside a stored link", () => {
    expect(isShown("link")).toBe(false)
    expect(
      isShown("link", [], {
        link: { url: "https://example.com", target: null },
      })
    ).toBe(true)
  })

  it("shows the Markdown view's item only in a field with the Markdown view, never by default", () => {
    expect(isShown("markdownView", DEFAULT_FEATURES)).toBe(false)
    expect(isShown("markdownView", [{ key: "markdownView", props: {} }])).toBe(
      true
    )
  })

  it("shows the horizontal rule's button only in a field with the feature, never by default", () => {
    expect(isShown("horizontalRule", DEFAULT_FEATURES)).toBe(false)
    expect(
      isShown("horizontalRule", [{ key: "horizontalRule", props: {} }])
    ).toBe(true)
  })

  it("shows the full-screen button only in a field with the full-screen feature", () => {
    expect(isShown("fullScreen")).toBe(false)
    expect(isShown("fullScreen", [{ key: "fullScreen", props: {} }])).toBe(true)
  })
})
