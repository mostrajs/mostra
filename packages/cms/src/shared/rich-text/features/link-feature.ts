import { hasControlCharacters } from "../../sanitize/has-control-characters"
import { validateUrl } from "../../sanitize/validate-url"
import type { RichTextFeatureOf, RichTextFeatureProps } from "../types/feature"
import { CONTROL_CHARACTERS_MESSAGE } from "../../sanitize/constants/control-characters"
import { UNREADABLE_NODE_MESSAGE } from "../constants/unreadable-node"
import type { RichTextFeatureDefinition } from "../types/feature-definition"

/**
 * Links, Lexical's `link` and `autolink` nodes, whose URLs pass the field's link policy.
 *
 * @param props - `linkPolicy`, each key replacing the default policy's.
 * @returns The feature.
 */
export const LinkFeature = (
  props: RichTextFeatureProps["link"] = {}
): RichTextFeatureOf<"link"> => ({ key: "link", props })

/** What the check of a document and the editor read for `link`. */
export const LINK_FEATURE_DEFINITION: RichTextFeatureDefinition<"link"> = {
  key: "link",
  nodeTypes: ["link", "autolink"],
  notAllowedMessage: "Remove the links: this field does not allow them",
  findNodeErrors: (node, { linkPolicy }) => {
    const messages: string[] = []
    const urlVerdict =
      typeof node.url === "string"
        ? validateUrl(node.url, linkPolicy)
        : UNREADABLE_NODE_MESSAGE

    if (urlVerdict !== true) {
      messages.push(urlVerdict)
    }

    if (![undefined, null, "_blank"].includes(node.target as never)) {
      messages.push("Open the link in this tab or in a new one")
    }

    // A renderer writes the title as an attribute, so it is held to a text field's rules.
    if (node.title !== undefined && node.title !== null) {
      if (typeof node.title !== "string") {
        messages.push(UNREADABLE_NODE_MESSAGE)
      } else if (hasControlCharacters(node.title, { multiline: false })) {
        messages.push(CONTROL_CHARACTERS_MESSAGE)
      }
    }

    return messages
  },
}
