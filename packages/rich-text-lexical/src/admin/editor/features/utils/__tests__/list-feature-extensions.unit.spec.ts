import { LinkExtension } from "@lexical/link"
import type { AnyLexicalExtensionArgument } from "lexical"
import { DEFAULT_LINK_POLICY } from "../../../../../../../../../shared/sanitize/constants/link-policy"
import type { ResolvedRichTextFeature } from "../../../../../../../../../shared/rich-text/types/feature"
import { MarkdownPasteExtension } from "../../markdown-shortcuts/extensions/markdown-paste-extension"
import { MarkdownShortcutsExtension } from "../../markdown-shortcuts/extensions/markdown-shortcuts-extension"
import { listFeatureExtensions } from "../list-feature-extensions"

const HEADING: ResolvedRichTextFeature = {
  key: "heading",
  props: { enabledHeadingSizes: ["h2"] },
}
const SHORTCUTS: ResolvedRichTextFeature = {
  key: "markdownShortcuts",
  props: {},
}

/**
 * Names the extensions a field's features add.
 *
 * @param features - The field's features.
 * @returns Each extension's name, in order.
 */
const listExtensionNames = (features: ResolvedRichTextFeature[]): string[] =>
  listFeatureExtensions({ features }).map(
    (argument: AnyLexicalExtensionArgument) =>
      Array.isArray(argument) ? argument[0].name : argument.name
  )

describe("listFeatureExtensions", () => {
  it("adds typed and pasted Markdown only with the Markdown shortcuts feature", () => {
    expect(listExtensionNames([HEADING, SHORTCUTS])).toEqual([
      MarkdownShortcutsExtension.name,
      MarkdownPasteExtension.name,
    ])
    expect(listExtensionNames([HEADING])).toEqual([])
  })

  it("adds the link extension, with the field's policy, only with the link feature", () => {
    const [link] = listFeatureExtensions({
      features: [{ key: "link", props: { linkPolicy: DEFAULT_LINK_POLICY } }],
    })

    expect(Array.isArray(link) && link[0]).toBe(LinkExtension)
    expect(listExtensionNames([{ key: "bold", props: {} }])).toEqual([])
  })

  it("gives the shortcuts the Markdown of the field's features", () => {
    const [shortcuts] = listFeatureExtensions({
      features: [{ key: "blockquote", props: {} }, SHORTCUTS],
    })

    expect(
      Array.isArray(shortcuts) &&
        (shortcuts[1] as { transformers: unknown[] }).transformers
    ).toHaveLength(1)
  })

  it("gives the shortcuts and the paste no link, which would skip the link policy", () => {
    const extensions = listFeatureExtensions({
      features: [
        { key: "link", props: { linkPolicy: DEFAULT_LINK_POLICY } },
        SHORTCUTS,
      ],
    })
    /**
     * Reads the transformers one of the field's extensions is configured with.
     *
     * @param name - The extension's name.
     * @returns Its transformers, or none when the field lacks it.
     */
    const listTransformers = (name: string) =>
      extensions.flatMap((argument) =>
        Array.isArray(argument) && argument[0].name === name
          ? (argument[1] as { transformers: unknown[] }).transformers
          : []
      )

    expect(listTransformers(MarkdownShortcutsExtension.name)).toEqual([])
    expect(listTransformers(MarkdownPasteExtension.name)).toEqual([])
  })
})
