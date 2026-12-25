import { escapeHtml } from "../../../sanitize/escape-html"
import { formatHtml } from "../format-html"
import type { RichTextNode } from "../../types/document"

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

describe("formatHtml", () => {
  it("writes a horizontal rule as a void hr", () => {
    const document = buildDocument(
      buildNode("paragraph", [buildText("a")]),
      buildNode("horizontalrule"),
      buildNode("paragraph", [buildText("b")])
    )

    expect(formatHtml(document)).toBe("<p>a</p><hr><p>b</p>")
  })

  it("writes a document holding every node and mark of the format", () => {
    const document = buildDocument(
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

    expect(formatHtml(document)).toBe(
      "<h2>Opening hours</h2>" +
        "<p>Open <strong>every day</strong> and <strong><em>late</em></strong><br>" +
        '<a href="/contact" target="_blank" rel="noopener noreferrer">Contact</a></p>' +
        "<blockquote><em>Good coffee</em></blockquote>" +
        "<p><u>u</u><s>s</s><code>c</code><sub>2</sub><sup>3</sup></p>" +
        '<ol start="3"><li>Monday</li><li>Friday</li></ol>'
    )
  })

  it("escapes text and every attribute it writes", () => {
    const document = buildDocument(
      buildNode("paragraph", [
        buildText("<script>alert(1)</script> & more"),
        buildNode("link", [buildText("q")], { url: '/s?q="x"', title: "<b>" }),
      ])
    )

    expect(formatHtml(document)).toBe(
      "<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; more" +
        '<a href="/s?q=&quot;x&quot;" title="&lt;b&gt;">q</a></p>'
    )
  })

  it("writes an unsafe link as its text only", () => {
    const document = buildDocument(
      buildNode("paragraph", [
        buildNode("link", [buildText("click")], { url: "javascript:alert(1)" }),
      ])
    )

    expect(formatHtml(document)).toBe("<p>click</p>")
  })

  it("writes a node it does not know as its children", () => {
    const document = buildDocument(
      buildNode("paragraph", [buildNode("mention", [buildText("Ann")])])
    )

    expect(formatHtml(document, { onUnknownNode: false })).toBe("<p>Ann</p>")
  })

  it("writes an element through the host's component for its key, with raw attributes and rendered children", () => {
    const document = buildDocument(
      buildNode("paragraph", [
        buildNode("link", [buildText("A & B", { format: 1 })], {
          url: "/a?x=1&y=2",
        }),
      ])
    )

    expect(
      formatHtml(document, {
        components: {
          link: ({ attributes, children }) =>
            `<a class="link" href="${escapeHtml(attributes.href)}">${children}</a>`,
        },
      })
    ).toBe(
      '<p><a class="link" href="/a?x=1&amp;y=2"><strong>A &amp; B</strong></a></p>'
    )
  })

  it("replaces a mark's element with a host's component by its key", () => {
    const document = buildDocument(
      buildNode("paragraph", [buildText("x = 1", { format: 16 })])
    )

    expect(
      formatHtml(document, {
        components: {
          inlineCode: ({ children }) => `<kbd>${children}</kbd>`,
        },
      })
    ).toBe("<p><kbd>x = 1</kbd></p>")
  })

  it("gives a host's component the stored node", () => {
    const heading = buildNode("heading", [buildText("T")], { tag: "h2" })
    const component = jest.fn(() => "")

    formatHtml(buildDocument(heading), { components: { heading: component } })

    expect(component).toHaveBeenCalledWith({
      tag: "h2",
      attributes: {},
      children: "T",
      node: heading,
    })
  })

  it("writes a line break that holds children as its children, and no br", () => {
    const document = buildDocument(
      buildNode("paragraph", [buildNode("linebreak", [buildText("x")])])
    )

    expect(formatHtml(document, { onUnknownNode: false })).toBe("<p>x</p>")
  })

  it("writes nothing for an empty or unreadable value", () => {
    expect(formatHtml(null)).toBe("")
    expect(formatHtml({ root: "x" })).toBe("")
  })
})
