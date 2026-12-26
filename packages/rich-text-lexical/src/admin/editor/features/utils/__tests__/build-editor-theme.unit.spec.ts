import { buildEditorTheme } from "../build-editor-theme"

describe("buildEditorTheme", () => {
  it("merges the core's classes with every feature's into the editor's theme", () => {
    expect(buildEditorTheme()).toEqual({
      paragraph: "cms-rich-text-paragraph mb-2",
      heading: {
        h1: "h1-core mb-2",
        h2: "h2-core mb-2",
        h3: "h3-core mb-2",
        h4: "txt-compact-large-plus mb-2",
        h5: "txt-compact-medium-plus mb-2",
        h6: "txt-compact-small-plus mb-2",
      },
      quote: "border-ui-border-strong text-ui-fg-subtle mb-2 border-l-4 pl-3",
      list: {
        ul: "cms-rich-text-bullet-list mb-2 pl-5",
        ol: "cms-rich-text-numbered-list mb-2 pl-5",
        nested: { listitem: "list-none" },
      },
      link: "text-ui-fg-interactive hover:text-ui-fg-interactive-hover",
      hr: "cms-rich-text-hr",
      hrSelected: "cms-rich-text-hr-selected",
      text: {
        italic: "cms-rich-text-italic",
        underline: "underline",
        strikethrough: "line-through",
        underlineStrikethrough: "cms-rich-text-underline-strikethrough",
      },
    })
  })
})
