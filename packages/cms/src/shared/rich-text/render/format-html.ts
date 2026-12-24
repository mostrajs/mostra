import { VOID_TAGS } from "./constants/elements"
import { escapeHtml } from "../../sanitize/escape-html"
import {
  buildRenderTree,
  type RichTextRenderOptions,
} from "./build-render-tree"
import type { RenderNode, RenderKey } from "./types/render-tree"
import type { RichTextNode } from "../types/document"

/** What a host's HTML component gets for one element of the tree. */
export type HtmlComponentProps = {
  /** The element the plugin renders by default. */
  tag: string
  /** Raw: a component escapes each value it writes, with `escapeHtml`. */
  attributes: Record<string, string>
  /** The element's children, already rendered and escaped. */
  children: string
  /** The stored node. */
  node: RichTextNode
}

/** A host's HTML for the elements of one key: the markup it returns is written as it is. */
export type HtmlComponent = (props: HtmlComponentProps) => string

/** A host's HTML components, by the key of the elements each replaces. */
export type HtmlComponents = Partial<Record<RenderKey, HtmlComponent>>

/** How `formatHtml` builds the tree and writes it. */
export type RichTextHtmlOptions = RichTextRenderOptions & {
  /** The host's components; an element without one is written as the plugin's default. */
  components?: HtmlComponents
}

/**
 * Writes an element of the tree as the plugin's default HTML: its tag, its attributes escaped and
 * quoted, and its rendered children. The tag and the attribute names come from the render tree, never
 * from stored data.
 *
 * @param props - The element's tag, attributes and rendered children.
 * @returns The element's HTML.
 */
const formatHtmlElement = ({
  tag,
  attributes,
  children,
}: Pick<HtmlComponentProps, "tag" | "attributes" | "children">): string => {
  const attributesHtml = Object.entries(attributes)
    .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
    .join("")

  return VOID_TAGS.has(tag)
    ? `<${tag}${attributesHtml}>`
    : `<${tag}${attributesHtml}>${children}</${tag}>`
}

/**
 * Writes nodes of the render tree as HTML, in order.
 *
 * @param nodes - The nodes.
 * @param components - The host's components, if any.
 * @returns Their HTML.
 */
const formatNodesHtml = (
  nodes: RenderNode[],
  components: HtmlComponents | undefined
): string =>
  nodes
    .map((renderNode) => {
      if (renderNode.kind === "text") {
        return escapeHtml(renderNode.text)
      }

      const children = formatNodesHtml(renderNode.children, components)

      if (renderNode.kind === "unknown") {
        return children
      }

      const { key, tag, attributes, node } = renderNode
      const component = components?.[key]

      return component
        ? component({ tag, attributes, children, node })
        : formatHtmlElement({ tag, attributes, children })
    })
    .join("")

/**
 * Turns a stored rich text value into HTML, for a storefront in any framework: every text and attribute
 * escaped, every link made safe, each element written as the host's component for its key returns it or
 * as the plugin's default, and a node the renderer does not know written as its children.
 *
 * @param value - The value as stored: the Store API's object, or the column's text.
 * @param options - The host's components, its link policy and its report of unknown nodes.
 * @returns The HTML, empty for an empty or unreadable value.
 */
export const formatHtml = (
  value: unknown,
  options: RichTextHtmlOptions = {}
): string =>
  formatNodesHtml(buildRenderTree(value, options), options.components)
