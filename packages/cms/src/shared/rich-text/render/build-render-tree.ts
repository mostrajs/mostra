import {
  EMPTY_ELEMENTS,
  FIXED_ELEMENTS,
  LIST_TAGS,
  MARKS,
} from "./constants/elements"
import { LOG_PREFIX } from "../../message/constants/log-prefix"
import { isRecord } from "../../object/is-record"
import { isSafeLinkUrl } from "../../sanitize/is-safe-link-url"
import { validateUrl } from "../../sanitize/validate-url"
import { HEADINGS } from "../features/heading-feature"
import { parseDocument } from "../utils/parse-document"
import type {
  RenderElementNode,
  RenderKey,
  RenderNode,
} from "./types/render-tree"
import { MAX_DEPTH } from "../constants/max-depth"
import type { RichTextNode } from "../types/document"
import type { LinkPolicy } from "../../sanitize/types/link-policy"

/** How the render tree is built. */
export type RichTextRenderOptions = {
  /**
   * Narrows the links rendered beyond the safety floor every renderer applies: a link this policy
   * refuses renders its text only.
   */
  linkPolicy?: LinkPolicy
  /**
   * Called once per node type and render for a node the renderer does not know, one that breaks the
   * format's shape, or one nested too deep. `console.warn` when left out; `false` silences it.
   */
  onUnknownNode?: ((node: RichTextNode) => void) | false
}

/** The depth limit as a reason to report, apart from every node type, which is text. */
const DEPTH_REASON = Symbol("depth")

/** What one render carries down the tree. */
type BuildContext = {
  options: RichTextRenderOptions
  /** The reasons already reported, so each is reported once per render. */
  reportedReasons: Set<string | symbol>
}

/**
 * Tells whether a stored value is a node the tree can read: an object with a text `type`.
 *
 * @param value - The value.
 * @returns Whether it is a node.
 */
const isRenderableNode = (value: unknown): value is RichTextNode =>
  isRecord(value) && typeof value.type === "string"

/**
 * Writes the warning of a reason, for a storefront's developer.
 *
 * @param reason - A node type, or the depth limit.
 * @returns The warning.
 */
const formatUnknownNodeWarning = (reason: string | symbol): string =>
  reason === DEPTH_REASON
    ? `${LOG_PREFIX} A rich text document nests deeper than ${MAX_DEPTH} levels. The nodes below that level are not rendered.`
    : `${LOG_PREFIX} A rich text node "${String(reason)}" is not one this renderer knows, or breaks the format's shape. Its children render without it. The storefront may hold an older @mostrajs/cms than the backend.`

/**
 * Reports a node once per reason and render: through the host's `onUnknownNode`, or `console.warn` when
 * the host gives none, and not at all when it gives `false`.
 *
 * @param node - The node.
 * @param reason - Its type, or the depth limit.
 * @param context - The render.
 */
const reportUnknownNode = (
  node: RichTextNode,
  reason: string | symbol,
  context: BuildContext
): void => {
  const { onUnknownNode } = context.options

  if (onUnknownNode === false || context.reportedReasons.has(reason)) {
    return
  }

  context.reportedReasons.add(reason)

  if (onUnknownNode) {
    onUnknownNode(node)
  } else {
    // The one side effect of ./shared: a storefront's developer learns of a node their renderer lacks.
    console.warn(formatUnknownNodeWarning(reason))
  }
}

/**
 * Builds an element of the tree.
 *
 * @param key - The key a host's component is found by.
 * @param tag - The default element.
 * @param attributes - Its DOM attributes.
 * @param children - Its children.
 * @param node - The stored node.
 * @returns The element.
 */
const buildElement = (
  key: RenderKey,
  tag: string,
  attributes: Record<string, string>,
  children: RenderNode[],
  node: RichTextNode
): RenderElementNode => ({
  kind: "element",
  key,
  tag,
  attributes,
  children,
  node,
})

/**
 * Builds a node the renderer cannot render as stored, with its children, and reports it.
 *
 * @param node - The node.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns The node as unknown.
 */
const buildUnknownNodes = (
  node: RichTextNode,
  context: BuildContext,
  depth: number
): RenderNode[] => {
  reportUnknownNode(node, node.type, context)
  return [
    { kind: "unknown", node, children: buildChildNodes(node, context, depth) },
  ]
}

/**
 * Builds a text node: its text, wrapped in its marks. An empty text renders nothing.
 *
 * @param node - The text node.
 * @returns The text, or nothing.
 */
const buildTextNodes = (node: RichTextNode): RenderNode[] => {
  const text = typeof node.text === "string" ? node.text : ""

  if (!text) {
    return []
  }

  const format = typeof node.format === "number" ? node.format : 0

  // From the last mark to the first, so the first mark of MARKS ends up outside.
  return [
    MARKS.reduceRight<RenderNode>(
      (inner, mark) =>
        format & mark.bit
          ? buildElement(mark.key, mark.tag, {}, [inner], node)
          : inner,
      { kind: "text", text }
    ),
  ]
}

/**
 * Builds a node whose element holds nothing, a line break or a horizontal rule. One that holds
 * children breaks the format's shape, so it renders as unknown, with its children, rather than as a
 * `br` or an `hr` that cannot hold them.
 *
 * @param node - The node.
 * @param element - Its key and its tag.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns The element, or the node as unknown.
 */
const buildEmptyNodes = (
  node: RichTextNode,
  element: { key: RenderKey; tag: string },
  context: BuildContext,
  depth: number
): RenderNode[] =>
  Array.isArray(node.children) && node.children.length
    ? buildUnknownNodes(node, context, depth)
    : [buildElement(element.key, element.tag, {}, [], node)]

/**
 * Builds a link: an `a` when its URL is safe, and allowed by the host's `linkPolicy` when it gives one;
 * its children alone otherwise. A link opens in a new tab only with `target` `_blank`, with a `rel` of
 * the renderer's own.
 *
 * @param node - The link or autolink node.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns The link, or its children.
 */
const buildLinkNodes = (
  node: RichTextNode,
  context: BuildContext,
  depth: number
): RenderNode[] => {
  const children = buildChildNodes(node, context, depth)
  const url = typeof node.url === "string" ? node.url : ""
  const { linkPolicy } = context.options

  if (
    !isSafeLinkUrl(url) ||
    (linkPolicy && validateUrl(url, linkPolicy) !== true)
  ) {
    return children
  }

  return [
    buildElement(
      "link",
      "a",
      {
        href: url,
        ...(node.target === "_blank"
          ? { target: "_blank", rel: "noopener noreferrer" }
          : {}),
        ...(typeof node.title === "string" && node.title
          ? { title: node.title }
          : {}),
      },
      children,
      node
    ),
  ]
}

/**
 * Builds a heading, whose element is its stored `tag` when HTML has that level.
 *
 * @param node - The heading node.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns The heading, or the node as unknown.
 */
const buildHeadingNodes = (
  node: RichTextNode,
  context: BuildContext,
  depth: number
): RenderNode[] =>
  typeof node.tag === "string" && (HEADINGS as string[]).includes(node.tag)
    ? [
        buildElement(
          "heading",
          node.tag,
          {},
          buildChildNodes(node, context, depth),
          node
        ),
      ]
    : buildUnknownNodes(node, context, depth)

/**
 * Builds a list, `ul` or `ol` by its `listType`; a numbered list starting past 1 keeps its `start`.
 *
 * @param node - The list node.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns The list, or the node as unknown.
 */
const buildListNodes = (
  node: RichTextNode,
  context: BuildContext,
  depth: number
): RenderNode[] => {
  const tag =
    typeof node.listType === "string" ? LIST_TAGS.get(node.listType) : undefined

  if (!tag) {
    return buildUnknownNodes(node, context, depth)
  }

  const start = node.start
  const attributes: Record<string, string> =
    tag === "ol" &&
    typeof start === "number" &&
    Number.isInteger(start) &&
    start > 1
      ? { start: String(start) }
      : {}

  return [
    buildElement(
      "list",
      tag,
      attributes,
      buildChildNodes(node, context, depth),
      node
    ),
  ]
}

/**
 * Builds the render nodes of one stored value, by its type. A value that is no node renders nothing,
 * and a node past `MAX_DEPTH` is dropped and reported.
 *
 * @param storedNode - The stored value.
 * @param context - The render.
 * @param depth - Its depth under the root, from 1.
 * @returns Its render nodes.
 */
const buildNodes = (
  storedNode: unknown,
  context: BuildContext,
  depth: number
): RenderNode[] => {
  if (!isRenderableNode(storedNode)) {
    return []
  }

  if (depth > MAX_DEPTH) {
    reportUnknownNode(storedNode, DEPTH_REASON, context)
    return []
  }

  switch (storedNode.type) {
    case "text":
      return buildTextNodes(storedNode)
    case "heading":
      return buildHeadingNodes(storedNode, context, depth)
    case "list":
      return buildListNodes(storedNode, context, depth)
    case "link":
    case "autolink":
      return buildLinkNodes(storedNode, context, depth)
  }

  const emptyElement = EMPTY_ELEMENTS.get(storedNode.type)

  if (emptyElement) {
    return buildEmptyNodes(storedNode, emptyElement, context, depth)
  }

  const fixedElement = FIXED_ELEMENTS.get(storedNode.type)

  return fixedElement
    ? [
        buildElement(
          fixedElement.key,
          fixedElement.tag,
          {},
          buildChildNodes(storedNode, context, depth),
          storedNode
        ),
      ]
    : buildUnknownNodes(storedNode, context, depth)
}

/**
 * Builds the render nodes of a node's children, one level deeper.
 *
 * @param node - The node.
 * @param context - The render.
 * @param depth - The node's depth under the root.
 * @returns Its children's render nodes, in order.
 */
const buildChildNodes = (
  node: RichTextNode,
  context: BuildContext,
  depth: number
): RenderNode[] =>
  Array.isArray(node.children)
    ? node.children.flatMap((child) => buildNodes(child, context, depth + 1))
    : []

/**
 * Turns a stored rich text value into the render tree every adapter maps one to one: each tag and
 * attribute decided by the format's node table, each link made safe, and each node the renderer does not
 * know kept as `unknown` with its children, so no text is lost. Texts and attributes stay raw for the
 * adapter to escape.
 *
 * @param value - The value as stored: the Store API's object, or the column's text, which
 * `parseDocument` reads.
 * @param options - The host's link policy and its report of unknown nodes.
 * @returns The nodes under the document's root, empty for an empty or unreadable value.
 */
export const buildRenderTree = (
  value: unknown,
  options: RichTextRenderOptions = {}
): RenderNode[] => {
  const document = parseDocument(value)

  if (!document) {
    return []
  }

  return buildChildNodes(
    document.root,
    { options, reportedReasons: new Set() },
    0
  )
}
