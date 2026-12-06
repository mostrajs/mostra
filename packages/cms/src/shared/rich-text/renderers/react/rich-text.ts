import {
  createElement,
  Fragment,
  type ReactElement,
  type ReactNode,
  type ComponentType,
} from "react"
import {
  buildRenderTree,
  type RichTextRenderOptions,
} from "../../render/build-render-tree"
import type { RenderNode, RenderKey } from "../../render/types/render-tree"
import type { RichTextNode } from "../../types/document"

/** What a host's React component gets for one element of the render tree. */
export type ReactRichTextComponentProps = {
  /** The element the plugin renders by default. */
  tag: string
  /** The element's attributes, already checked, such as a link's `href`. React escapes them. */
  attributes: Record<string, string>
  /** The element's content. */
  children?: ReactNode
  /** The stored node. */
  node: RichTextNode
}

/** A host's React components, by the key of the elements each replaces. */
export type ReactRichTextComponents = Partial<
  Record<RenderKey, ComponentType<ReactRichTextComponentProps>>
>

/** The props of `RichText`. */
export type RichTextProps = RichTextRenderOptions & {
  /** The value as stored: the Store API's object, or the column's text. */
  value: unknown
  /** The host's components; an element without one renders as the plugin's default. */
  components?: ReactRichTextComponents
}

/**
 * Turns a node of the render tree into React: a text as a string, which React escapes, an unknown
 * node as its children, and an element as the host's component for its key or as its tag.
 *
 * @param renderNode - The node.
 * @param components - The host's components, if any.
 * @returns The node in React.
 */
const buildRenderElement = (
  renderNode: RenderNode,
  components: ReactRichTextComponents | undefined
): ReactNode => {
  if (renderNode.kind === "text") {
    return renderNode.text
  }

  // Children go in as arguments, so React takes them as static and asks for no keys.
  const children = renderNode.children.map((child) =>
    buildRenderElement(child, components)
  )

  if (renderNode.kind === "unknown") {
    return createElement(Fragment, null, ...children)
  }

  const { key, tag, attributes, node } = renderNode
  const component = components?.[key]

  return component
    ? createElement(component, { tag, attributes, node }, ...children)
    : createElement(tag, attributes, ...children)
}

/**
 * Renders a stored rich text value in React: every tag and attribute from the plugin's render tree,
 * every link checked, a node the renderer does not know as its children, and each element as the
 * host's component for its key or as the plugin's default. It holds no hook and no client code, so
 * it renders in a server component as in a client one.
 *
 * @param props - The value, the host's components, its link policy and its report of unknown nodes.
 * @returns The rendered document, empty for an empty or unreadable value.
 */
export const RichText = ({
  value,
  components,
  linkPolicy,
  onUnknownNode,
}: RichTextProps): ReactElement =>
  createElement(
    Fragment,
    null,
    ...buildRenderTree(value, { linkPolicy, onUnknownNode }).map((renderNode) =>
      buildRenderElement(renderNode, components)
    )
  )
