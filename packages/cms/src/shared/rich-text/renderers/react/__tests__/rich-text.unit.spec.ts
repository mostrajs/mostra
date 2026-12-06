import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import {
  RichText,
  type ReactRichTextComponentProps,
  type RichTextProps,
} from "../rich-text"
import type { RichTextNode } from "../../../types/document"

/**
 * Builds a text node.
 *
 * @param text - Its text.
 * @param overrides - Keys replacing the defaults, such as its `format` bits.
 * @returns The node.
 */
const buildText = (
  text: string,
  overrides: Partial<RichTextNode> = {}
): RichTextNode => ({ type: "text", text, format: 0, ...overrides })

/**
 * Builds a stored node with children.
 *
 * @param type - Its type.
 * @param children - Its children.
 * @param overrides - Keys of its type.
 * @returns The node.
 */
const buildNode = (
  type: string,
  children: RichTextNode[] = [],
  overrides: Partial<RichTextNode> = {}
): RichTextNode => ({ type, children, ...overrides })

/**
 * Builds a document of root nodes.
 *
 * @param blocks - The root's children.
 * @returns The document.
 */
const buildDocument = (...blocks: RichTextNode[]) => ({
  root: { type: "root" as const, children: blocks },
})

/**
 * Renders `RichText` to static markup, as a server renders it.
 *
 * @param props - Its props.
 * @returns The markup.
 */
const renderRichText = (props: RichTextProps): string =>
  renderToStaticMarkup(createElement(RichText, props))

describe("RichText", () => {
  it("renders every node and mark of the format", () => {
    const value = buildDocument(
      buildNode("heading", [buildText("Opening hours")], { tag: "h2" }),
      buildNode("paragraph", [
        buildText("Open "),
        buildText("every day", { format: 1 }),
        buildText(" and "),
        buildText("late", { format: 3 }),
        buildNode("linebreak"),
        buildNode("link", [buildText("Contact")], {
          url: "/contact",
          target: "_blank",
        }),
      ]),
      buildNode("quote", [buildText("Good coffee", { format: 2 })]),
      buildNode("paragraph", [
        buildText("u", { format: 8 }),
        buildText("s", { format: 4 }),
        buildText("c", { format: 16 }),
        buildText("2", { format: 32 }),
        buildText("3", { format: 64 }),
      ]),
      buildNode(
        "list",
        [
          buildNode("listitem", [buildText("Monday")]),
          buildNode("listitem", [buildText("Friday")]),
        ],
        { listType: "number", start: 3 }
      )
    )

    expect(renderRichText({ value })).toBe(
      "<h2>Opening hours</h2>" +
        "<p>Open <strong>every day</strong> and <strong><em>late</em></strong><br/>" +
        '<a href="/contact" target="_blank" rel="noopener noreferrer">Contact</a></p>' +
        "<blockquote><em>Good coffee</em></blockquote>" +
        "<p><u>u</u><s>s</s><code>c</code><sub>2</sub><sup>3</sup></p>" +
        '<ol start="3"><li>Monday</li><li>Friday</li></ol>'
    )
  })

  it("renders a horizontal rule as an hr", () => {
    const value = buildDocument(
      buildNode("paragraph", [buildText("a")]),
      buildNode("horizontalrule"),
      buildNode("paragraph", [buildText("b")])
    )

    expect(renderRichText({ value })).toBe("<p>a</p><hr/><p>b</p>")
  })

  it("reads the column's JSON text as the Store API's object", () => {
    const value = buildDocument(buildNode("paragraph", [buildText("Hi")]))

    expect(renderRichText({ value: JSON.stringify(value) })).toBe("<p>Hi</p>")
  })

  it("lets React escape text and attributes", () => {
    const value = buildDocument(
      buildNode("paragraph", [
        buildText("<script>alert(1)</script>"),
        buildNode("link", [buildText("q")], { url: '/s?q="x"' }),
      ])
    )

    expect(renderRichText({ value })).toBe(
      '<p>&lt;script&gt;alert(1)&lt;/script&gt;<a href="/s?q=&quot;x&quot;">q</a></p>'
    )
  })

  it("renders an unsafe link as its text only, and narrows links to the host's policy", () => {
    const value = buildDocument(
      buildNode("paragraph", [
        buildNode("link", [buildText("a")], { url: "javascript:alert(1)" }),
        buildNode("link", [buildText("b")], { url: "/about" }),
      ])
    )

    expect(renderRichText({ value })).toBe('<p>a<a href="/about">b</a></p>')
    expect(
      renderRichText({
        value,
        linkPolicy: { protocols: ["https"], relative: false },
      })
    ).toBe("<p>ab</p>")
  })

  it("renders a node it does not know as its children, and reports it", () => {
    const onUnknownNode = jest.fn()
    const value = buildDocument(
      buildNode("paragraph", [buildNode("mention", [buildText("Ann")])])
    )

    expect(renderRichText({ value, onUnknownNode })).toBe("<p>Ann</p>")
    expect(onUnknownNode).toHaveBeenCalledWith(
      expect.objectContaining({ type: "mention" })
    )
  })

  it("renders an element through the host's component for its key, with its props", () => {
    const received: Omit<ReactRichTextComponentProps, "children">[] = []
    const link = buildNode("link", [buildText("About", { format: 1 })], {
      url: "/about",
    })

    /**
     * A host's link, as a storefront writes one with its router's link.
     *
     * @param props - The element's props.
     * @returns The link.
     */
    const HostLink = ({
      tag,
      attributes,
      children,
      node,
    }: ReactRichTextComponentProps) => {
      received.push({ tag, attributes, node })
      return createElement(
        "a",
        { className: "text-link", href: attributes.href },
        children
      )
    }

    expect(
      renderRichText({
        value: buildDocument(buildNode("paragraph", [link])),
        components: { link: HostLink },
      })
    ).toBe(
      '<p><a class="text-link" href="/about"><strong>About</strong></a></p>'
    )
    expect(received).toEqual([
      { tag: "a", attributes: { href: "/about" }, node: link },
    ])
  })

  it("renders a line break that holds children as its children, without throwing", () => {
    const value = buildDocument(
      buildNode("paragraph", [buildNode("linebreak", [buildText("x")])])
    )

    expect(renderRichText({ value, onUnknownNode: false })).toBe("<p>x</p>")
  })

  it("warns through console.warn by default, and not with onUnknownNode false", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined)
    const value = buildDocument(buildNode("mention"))

    try {
      renderRichText({ value })
      renderRichText({ value, onUnknownNode: false })

      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it("renders a mark through the host's component for its key", () => {
    /**
     * A host's bold, as a storefront styles it.
     *
     * @param props - The mark's props.
     * @returns The mark.
     */
    const HostBold = ({ children }: ReactRichTextComponentProps) =>
      createElement("b", { className: "font-semibold" }, children)

    expect(
      renderRichText({
        value: buildDocument(
          buildNode("paragraph", [buildText("Strong", { format: 1 })])
        ),
        components: { bold: HostBold },
      })
    ).toBe('<p><b class="font-semibold">Strong</b></p>')
  })

  it("renders nothing for an empty or unreadable value", () => {
    expect(renderRichText({ value: null })).toBe("")
    expect(renderRichText({ value: { root: "x" } })).toBe("")
  })
})
