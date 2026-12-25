import {
  $createHorizontalRuleNode,
  $isHorizontalRuleNode,
  HorizontalRuleNode,
  INSERT_HORIZONTAL_RULE_COMMAND,
} from "@lexical/extension"
import type { ElementTransformer } from "@lexical/markdown"
import type { EditorFeature } from "../types/editor-feature"
import { HorizontalRuleButton } from "./horizontal-rule-button"

/**
 * The Markdown of a horizontal rule, which `@lexical/markdown` does not ship: `---`, `***` or `___`
 * alone on a line make one, and the Markdown view writes `---`.
 */
const HORIZONTAL_RULE_TRANSFORMER: ElementTransformer = {
  dependencies: [HorizontalRuleNode],
  export: (node) => ($isHorizontalRuleNode(node) ? "---" : null),
  regExp: /^(---|\*\*\*|___)\s?$/,
  replace: (parentNode, _children, _match, isImport) => {
    const rule = $createHorizontalRuleNode()

    // Typed at the end of the document, the rule goes above the line, which stays for the next text.
    if (isImport || parentNode.getNextSibling() !== null) {
      parentNode.replace(rule)
    } else {
      parentNode.insertBefore(rule)
    }
    rule.selectNext()
  },
  type: "element",
}

/**
 * Horizontal rules, which `HorizontalRuleExtension` registers in any field: their classes, the plugin's
 * own, as the dashboard holds no rule's margin or a selected node's outline, the button that inserts
 * one, and `---`.
 */
export const HORIZONTAL_RULE_EDITOR_FEATURE: EditorFeature<"horizontalRule"> = {
  key: "horizontalRule",
  theme: {
    hr: "cms-rich-text-hr",
    hrSelected: "cms-rich-text-hr-selected",
  },
  styles: [
    ".cms-rich-text-hr { margin: 0.75rem 0; border: 0; border-top: 1px solid var(--border-strong); }",
    ".cms-rich-text-hr-selected { outline: 2px solid var(--fg-interactive); outline-offset: 2px; }",
  ],
  items: [
    {
      key: "horizontalRule",
      placement: "toolbar",
      Component: HorizontalRuleButton,
    },
  ],
  refusedCommands: [INSERT_HORIZONTAL_RULE_COMMAND],
  markdownTransformers: () => [HORIZONTAL_RULE_TRANSFORMER],
}
