import { buildRenderTree } from "../build-render-tree"
import type { RenderElementNode, RenderNode } from "../types/render-tree"
import type { RichTextNode } from "../../types/document"

/**
 * Gets a render node that must be an element, so a test reads its children without a condition.
 *
 * @param node - The node.
 * @returns The element.
 * @throws When the node is no element.
 */
const getElement = (node: RenderNode): RenderElementNode => {
  if (node.kind !== "element") {
    throw new Error(`Expected an element, got ${node.kind}`)
  }
  return node
}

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
 * Builds the tree of one document, with warnings silenced unless asked for.
 *
 * @param blocks - The root's children.
 * @returns The tree.
 */
const buildTree = (...blocks: RichTextNode[]): RenderNode[] =>
  buildRenderTree(buildDocument(...blocks), { onUnknownNode: false })

/**
 * Writes a tree as compact markup, so a test reads what an adapter would render.
 *
 * @param nodes - The nodes.
 * @returns The markup.
 */
const formatTree = (nodes: RenderNode[]): string =>
  nodes
    .map((node) => {
      if (node.kind === "text") {
        return node.text
      }
      if (node.kind === "unknown") {
        return `?${node.node.type}(${formatTree(node.children)})`
      }
      const attributes = Object.entries(node.attributes)
        .map(([name, value]) => ` ${name}=${value}`)
        .join("")
      return `<${node.tag}${attributes}>${formatTree(node.children)}</${node.tag}>`
    })
    .join("")

describe("buildRenderTree", () => {
  describe("the value", () => {
    it.each([[null], [undefined], [{}], [42], [""]])(
      "gives an empty tree for %j",
      (value) => {
        expect(buildRenderTree(value)).toEqual([])
      }
    )

    it("reads a document object and the column's JSON text alike", () => {
      const document = buildDocument(buildNode("paragraph", [buildText("Hi")]))

      expect(formatTree(buildRenderTree(document))).toBe("<p>Hi</p>")
      expect(formatTree(buildRenderTree(JSON.stringify(document)))).toBe(
        "<p>Hi</p>"
      )
    })

    it("reads text that is no document's JSON as plain paragraphs, as parseDocument does", () => {
      expect(formatTree(buildRenderTree('{"root":'))).toBe('<p>{"root":</p>')
    })
  })

  describe("the node table", () => {
    it("maps a paragraph, a quote and a line break", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("a"),
              buildNode("linebreak"),
              buildText("b"),
            ]),
            buildNode("quote", [buildText("c")])
          )
        )
      ).toBe("<p>a<br></br>b</p><blockquote>c</blockquote>")
    })

    it("keeps a tab as a tab character, with its marks and in a link", () => {
      const tab = buildText("\t", { type: "tab" })

      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("a"),
              tab,
              { ...tab, format: 1 },
              buildNode("link", [tab], { url: "/b" }),
            ])
          )
        )
      ).toBe("<p>a\t<strong>\t</strong><a href=/b>\t</a></p>")
    })

    it("maps a horizontal rule to an empty hr, and one that holds children to unknown", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [buildText("a")]),
            buildNode("horizontalrule"),
            buildNode("horizontalrule", [buildText("x")])
          )
        )
      ).toBe("<p>a</p><hr></hr>?horizontalrule(x)")
    })

    it("keeps an empty paragraph, and drops an empty text", () => {
      expect(
        formatTree(buildTree(buildNode("paragraph", [buildText("")])))
      ).toBe("<p></p>")
    })

    it("maps a heading to its stored level", () => {
      expect(
        formatTree(
          buildTree(buildNode("heading", [buildText("T")], { tag: "h3" }))
        )
      ).toBe("<h3>T</h3>")
    })

    it("maps a bullet list, a numbered list, and a numbered list's start past 1", () => {
      const item = buildNode("listitem", [buildText("x")], { value: 7 })

      expect(
        formatTree(
          buildTree(
            buildNode("list", [item], { listType: "bullet", start: 3 }),
            buildNode("list", [item], { listType: "number", start: 1 }),
            buildNode("list", [item], { listType: "number", start: 3 })
          )
        )
      ).toBe(
        "<ul><li>x</li></ul><ol><li>x</li></ol><ol start=3><li>x</li></ol>"
      )
    })

    it("nests a list inside a list item", () => {
      expect(
        formatTree(
          buildTree(
            buildNode(
              "list",
              [
                buildNode("listitem", [
                  buildText("a"),
                  buildNode("list", [buildNode("listitem", [buildText("b")])], {
                    listType: "number",
                  }),
                ]),
              ],
              { listType: "bullet" }
            )
          )
        )
      ).toBe("<ul><li>a<ol><li>b</li></ol></li></ul>")
    })

    it("keeps the stored node and the key a host's component is found by", () => {
      const heading = buildNode("heading", [buildText("T")], { tag: "h2" })
      const [element] = buildTree(heading)

      expect(element).toMatchObject({
        kind: "element",
        key: "heading",
        node: heading,
      })
    })
  })

  describe("a nested list in an item of its own", () => {
    /**
     * Builds a list item holding one text.
     *
     * @param text - The text.
     * @returns The item.
     */
    const buildItem = (text: string): RichTextNode =>
      buildNode("listitem", [buildText(text)])

    /**
     * Builds a list.
     *
     * @param listType - `number` or `bullet`.
     * @param items - Its items.
     * @param start - The number of its first item.
     * @returns The list.
     */
    const buildList = (
      listType: string,
      items: RichTextNode[],
      start = 1
    ): RichTextNode => buildNode("list", items, { listType, start })

    /** A nested list in the item Lexical stores it in. */
    const nestedItem = buildNode("listitem", [
      buildList("bullet", [buildItem("n")]),
    ])

    it("goes into the item before it, so the next item keeps its number", () => {
      expect(
        formatTree(
          buildTree(
            buildList("number", [
              buildItem("one"),
              nestedItem,
              nestedItem,
              buildItem("two"),
            ])
          )
        )
      ).toBe(
        "<ol><li>one<ul><li>n</li></ul><ul><li>n</li></ul></li><li>two</li></ol>"
      )
    })

    it("goes into the item before it at every level, in a bulleted list too", () => {
      const twoLevels = buildNode("listitem", [
        buildList("bullet", [buildItem("n"), nestedItem]),
      ])

      expect(
        formatTree(buildTree(buildList("bullet", [buildItem("a"), twoLevels])))
      ).toBe("<ul><li>a<ul><li>n<ul><li>n</li></ul></li></ul></li></ul>")
    })

    it("keeps its item at the start of a list, and the next item gets the list's first number", () => {
      const items = [nestedItem, buildItem("one"), buildItem("two")]

      expect(
        formatTree(
          buildTree(
            buildList("number", items),
            buildList("number", items, 5),
            buildList("bullet", items)
          )
        )
      ).toBe(
        [
          "<ol><li><ul><li>n</li></ul></li><li value=1>one</li><li>two</li></ol>",
          "<ol start=5><li><ul><li>n</li></ul></li><li value=5>one</li><li>two</li></ol>",
          "<ul><li><ul><li>n</li></ul></li><li>one</li><li>two</li></ul>",
        ].join("")
      )
    })

    it("counts an empty item as one of its own", () => {
      expect(
        formatTree(
          buildTree(
            buildList("number", [
              buildItem("one"),
              buildNode("listitem"),
              buildItem("three"),
            ])
          )
        )
      ).toBe("<ol><li>one</li><li></li><li>three</li></ol>")
    })

    it("leaves the stored document unchanged", () => {
      const list = buildList("number", [
        nestedItem,
        buildItem("one"),
        nestedItem,
      ])
      const before = JSON.stringify(list)

      buildTree(list)

      expect(JSON.stringify(list)).toBe(before)
    })
  })

  describe("marks", () => {
    it("wraps a bold, an italic, and a bold italic text, bold outside", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("b", { format: 1 }),
              buildText("i", { format: 2 }),
              buildText("bi", { format: 3 }),
            ])
          )
        )
      ).toBe("<p><strong>b</strong><em>i</em><strong><em>bi</em></strong></p>")
    })

    it.each([
      [8, "<u>t</u>"],
      [4, "<s>t</s>"],
      [16, "<code>t</code>"],
      [32, "<sub>t</sub>"],
      [64, "<sup>t</sup>"],
    ])("wraps a text of format %i in its element", (format, html) => {
      expect(
        formatTree(
          buildTree(buildNode("paragraph", [buildText("t", { format })]))
        )
      ).toBe(`<p>${html}</p>`)
    })

    it("nests every mark from bold outside to inline code inside", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("t", { format: 1 | 2 | 4 | 8 | 16 | 64 }),
            ])
          )
        )
      ).toBe(
        "<p><strong><em><u><s><sup><code>t</code></sup></s></u></em></strong></p>"
      )
    })

    it("ignores the format bits of marks outside the format", () => {
      expect(
        formatTree(
          buildTree(buildNode("paragraph", [buildText("h", { format: 128 })]))
        )
      ).toBe("<p>h</p>")
    })

    it("keys a mark by its name, with its text node as the stored node", () => {
      const text = buildText("b", { format: 1 })
      const [paragraph] = buildTree(buildNode("paragraph", [text]))

      expect(getElement(paragraph).children[0]).toMatchObject({
        key: "bold",
        node: text,
      })
    })
  })

  describe("links", () => {
    /**
     * Builds a paragraph holding one link.
     *
     * @param overrides - The link's keys.
     * @param type - `link` or `autolink`.
     * @returns The paragraph.
     */
    const buildLinkParagraph = (
      overrides: Partial<RichTextNode>,
      type = "link"
    ): RichTextNode =>
      buildNode("paragraph", [buildNode(type, [buildText("go")], overrides)])

    it("maps a link and an autolink to an a with its href", () => {
      expect(
        formatTree(
          buildTree(
            buildLinkParagraph({ url: "/about" }),
            buildLinkParagraph({ url: "https://example.com" }, "autolink")
          )
        )
      ).toBe(
        "<p><a href=/about>go</a></p><p><a href=https://example.com>go</a></p>"
      )
    })

    it("opens a new tab only for target _blank, with a rel of its own, and keeps a title", () => {
      expect(
        formatTree(
          buildTree(
            buildLinkParagraph({
              url: "/a",
              target: "_blank",
              rel: "opener",
              title: "About",
            }),
            buildLinkParagraph({ url: "/b", target: "_top" })
          )
        )
      ).toBe(
        "<p><a href=/a target=_blank rel=noopener noreferrer title=About>go</a></p><p><a href=/b>go</a></p>"
      )
    })

    it.each([["javascript:alert(1)"], ["//evil.example"], [""], [undefined]])(
      "renders only the text of a link to %j",
      (url) => {
        expect(formatTree(buildTree(buildLinkParagraph({ url })))).toBe(
          "<p>go</p>"
        )
      }
    )

    it("keeps a link to # and to a scheme a field may allow", () => {
      expect(
        formatTree(
          buildTree(
            buildLinkParagraph({ url: "#" }),
            buildLinkParagraph({ url: "sms:+48123456789" })
          )
        )
      ).toBe("<p><a href=#>go</a></p><p><a href=sms:+48123456789>go</a></p>")
    })

    it("narrows the links to the host's link policy", () => {
      const tree = buildRenderTree(
        buildDocument(
          buildLinkParagraph({ url: "https://example.com" }),
          buildLinkParagraph({ url: "/about" })
        ),
        { linkPolicy: { protocols: ["https"], relative: false } }
      )

      expect(formatTree(tree)).toBe(
        "<p><a href=https://example.com>go</a></p><p>go</p>"
      )
    })

    it("keeps the stored URL on the node and only the checked one in the attributes", () => {
      const [paragraph] = buildTree(buildLinkParagraph({ url: "/about" }))
      const link = getElement(paragraph).children[0]

      expect(link).toMatchObject({
        key: "link",
        attributes: { href: "/about" },
        node: { url: "/about" },
      })
    })
  })

  describe("unknown and broken nodes", () => {
    it("keeps an unknown node's children, so no text is lost", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [buildNode("mention", [buildText("Ann")])])
          )
        )
      ).toBe("<p>?mention(Ann)</p>")
    })

    it.each([
      [
        "a heading of no HTML level",
        buildNode("heading", [buildText("x")], { tag: "script" }),
      ],
      [
        "a list of an unknown kind",
        buildNode("list", [buildText("x")], { listType: "check" }),
      ],
      [
        "a type naming an object's prototype",
        buildNode("constructor", [buildText("x")]),
      ],
    ])("renders %s as unknown", (_case, node) => {
      expect(formatTree(buildTree(node))).toBe(`?${node.type}(x)`)
    })

    it("skips a child that is no node", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("a"),
              null as unknown as RichTextNode,
              { text: "no type" } as unknown as RichTextNode,
            ])
          )
        )
      ).toBe("<p>a</p>")
    })

    it("reports each unknown type once per render to the host's callback", () => {
      const onUnknownNode = jest.fn()

      buildRenderTree(
        buildDocument(
          buildNode("mention", [buildText("a")]),
          buildNode("mention", [buildText("b")]),
          buildNode("poll")
        ),
        { onUnknownNode }
      )

      expect(onUnknownNode.mock.calls.map(([node]) => node.type)).toEqual([
        "mention",
        "poll",
      ])
    })

    it("warns through console.warn by default, with the package's prefix, and not with false", () => {
      const warn = jest
        .spyOn(console, "warn")
        .mockImplementation(() => undefined)
      const document = buildDocument(buildNode("mention"))

      try {
        buildRenderTree(document)
        buildRenderTree(document, { onUnknownNode: false })

        expect(warn).toHaveBeenCalledTimes(1)
        expect(warn.mock.calls[0][0]).toMatch(
          /^\[rich-text-lexical\] .*"mention"/
        )
      } finally {
        warn.mockRestore()
      }
    })

    it("drops nodes nested past 64 levels and reports it, without overflowing the stack", () => {
      const onUnknownNode = jest.fn()
      let deepest: RichTextNode = buildText("deep")

      for (let level = 0; level < 1000; level++) {
        deepest = buildNode("quote", [deepest])
      }

      const tree = buildRenderTree(buildDocument(deepest), {
        onUnknownNode,
      })

      expect(formatTree(tree)).not.toContain("deep")
      expect(onUnknownNode).toHaveBeenCalledTimes(1)
    })

    it("renders a text 64 levels deep, and drops one 65 levels deep", () => {
      /**
       * Builds a text under a chain of quotes, so the text sits one level below the last quote.
       *
       * @param quotes - How many quotes hold the text.
       * @returns The outermost quote.
       */
      const buildNestedText = (quotes: number): RichTextNode =>
        Array.from({ length: quotes }).reduce<RichTextNode>(
          (inner) => buildNode("quote", [inner]),
          buildText("deep")
        )

      expect(formatTree(buildTree(buildNestedText(63)))).toContain("deep")
      expect(formatTree(buildTree(buildNestedText(64)))).not.toContain("deep")
    })

    it("tells a node of type depth from the depth limit, and reports both", () => {
      const onUnknownNode = jest.fn()
      let deepest: RichTextNode = buildText("deep")

      for (let level = 0; level < 70; level++) {
        deepest = buildNode("quote", [deepest])
      }

      buildRenderTree(buildDocument(buildNode("depth"), deepest), {
        onUnknownNode,
      })

      expect(onUnknownNode).toHaveBeenCalledTimes(2)
    })

    it("renders a line break that holds children as unknown, with its children", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [buildNode("linebreak", [buildText("x")])])
          )
        )
      ).toBe("<p>?linebreak(x)</p>")
    })

    it.each([
      ["an upper-case level", "H2"],
      ["a level HTML lacks", "h7"],
      ["a level that is no text", 2],
    ])("renders a heading of %s as unknown", (_case, tag) => {
      expect(
        formatTree(buildTree(buildNode("heading", [buildText("x")], { tag })))
      ).toBe("?heading(x)")
    })

    it("renders nothing for a text that is no string, and no mark for a format that is no number", () => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildText("a", { text: 5 }),
              buildText("b", { format: "1" }),
            ])
          )
        )
      ).toBe("<p>b</p>")
    })
  })

  describe("attributes from stored values", () => {
    it.each([[2.5], ["3"], [0], [-1]])(
      "writes no start for a numbered list starting at %j",
      (start) => {
        expect(
          formatTree(
            buildTree(
              buildNode("list", [buildNode("listitem", [buildText("x")])], {
                listType: "number",
                start,
              })
            )
          )
        ).toBe("<ol><li>x</li></ol>")
      }
    )

    it.each([[""], [42]])("writes no title for a link titled %j", (title) => {
      expect(
        formatTree(
          buildTree(
            buildNode("paragraph", [
              buildNode("link", [buildText("go")], { url: "/a", title }),
            ])
          )
        )
      ).toBe("<p><a href=/a>go</a></p>")
    })
  })
})
