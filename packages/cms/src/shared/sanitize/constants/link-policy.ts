import type { LinkPolicy } from "../types/link-policy"
/** The policy of a field and a config that set none. */
export const DEFAULT_LINK_POLICY: LinkPolicy = {
  protocols: ["http", "https", "mailto", "tel"],
  relative: true,
}
