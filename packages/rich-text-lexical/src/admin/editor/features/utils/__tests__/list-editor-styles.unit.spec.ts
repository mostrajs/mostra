import { listEditorStyles } from "../list-editor-styles"

describe("listEditorStyles", () => {
  it("holds the rule of every class of the plugin's own, each once", () => {
    const styles = listEditorStyles()

    expect([...styles].sort()).toEqual(
      [
        ".cms-rich-text-italic { font-style: italic; }",
        ".cms-rich-text-underline-strikethrough { text-decoration-line: underline line-through; }",
        ".cms-rich-text-bullet-list { list-style-type: disc; }",
        ".cms-rich-text-numbered-list { list-style-type: decimal; }",
        ".cms-rich-text-hr { margin: 0.75rem 0; border: 0; border-top: 1px solid var(--border-strong); }",
        ".cms-rich-text-hr-selected { outline: 2px solid var(--fg-interactive); outline-offset: 2px; }",
        ".cms-rich-text-paragraph:last-child { margin-bottom: 0; }",
      ].sort()
    )
  })
})
