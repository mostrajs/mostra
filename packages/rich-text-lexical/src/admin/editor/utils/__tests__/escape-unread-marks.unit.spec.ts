import {
  BOLD_STAR,
  BOLD_UNDERSCORE,
  INLINE_CODE,
  ITALIC_STAR,
  ITALIC_UNDERSCORE,
  LINK,
  type Transformer,
} from "@lexical/markdown"
import { escapeUnreadMarks } from "../escape-unread-marks"

const ITALIC: Transformer[] = [ITALIC_STAR, ITALIC_UNDERSCORE]

describe("escapeUnreadMarks", () => {
  it.each([
    ["a pair", "**x**", String.raw`\*\*x\*\*`],
    ["a pair of _", "__x__", String.raw`\_\_x\_\_`],
    ["three marks", "***x***", String.raw`\*\**x*\*\*`],
    ["three marks of _", "___x___", String.raw`\_\__x_\_\_`],
    ["four marks", "****x****", String.raw`\*\*\*\*x\*\*\*\*`],
    ["three marks in a word", "a***b***c", String.raw`a\*\**b*\*\*c`],
    ["a pair in italic", "*a **b** c*", String.raw`*a \*\*b\*\* c*`],
    ["a pair in a list", "* **x**", String.raw`* \*\*x\*\*`],
    ["a pair on each line", "**x**\n**y**", "\\*\\*x\\*\\*\n\\*\\*y\\*\\*"],
  ])("escapes %s", (_case, markdown, escaped) => {
    expect(escapeUnreadMarks(markdown, ITALIC)).toBe(escaped)
  })

  it.each([
    ["single marks", "*x* and _y_"],
    ["a horizontal rule", "***"],
    ["marks between spaces", "2 ** 3"],
    ["a _ run between letters", "snake__case"],
    ["marks already escaped", String.raw`\*\*x\*\*`],
    ["an empty text", ""],
  ])("leaves %s", (_case, markdown) => {
    expect(escapeUnreadMarks(markdown, ITALIC)).toBe(markdown)
  })

  it("leaves inline code only in a field with inline code", () => {
    const markdown = "`**x**` ``a`__b__`` \\`**y**"

    expect(escapeUnreadMarks(markdown, [...ITALIC, INLINE_CODE])).toBe(
      "`**x**` ``a`__b__`` \\`\\*\\*y\\*\\*"
    )
    expect(escapeUnreadMarks("`**x**`", ITALIC)).toBe("`\\*\\*x\\*\\*`")
  })

  it("leaves a link's address, and escapes its text", () => {
    const markdown = "[**x**](/a/__b__) **y**"

    expect(escapeUnreadMarks(markdown, [...ITALIC, LINK])).toBe(
      "[\\*\\*x\\*\\*](/a/__b__) \\*\\*y\\*\\*"
    )
    expect(escapeUnreadMarks("[x](/a/__b__)", ITALIC)).toBe(
      "[x](/a/\\_\\_b\\_\\_)"
    )
  })

  it("returns the text unchanged for a field that reads both marks, or neither", () => {
    const markdown = "**x** __y__ ***z***"

    expect(
      escapeUnreadMarks(markdown, [...ITALIC, BOLD_STAR, BOLD_UNDERSCORE])
    ).toBe(markdown)
    expect(escapeUnreadMarks(markdown, [])).toBe(markdown)
    expect(escapeUnreadMarks(markdown, [BOLD_STAR])).toBe(markdown)
  })
})
