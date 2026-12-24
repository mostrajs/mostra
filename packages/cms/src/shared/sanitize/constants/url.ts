/** A scheme's name as RFC 3986 writes it. */
export const SCHEME_NAME_PATTERN = /^[a-z][a-z0-9+.-]*$/

/** Schemes that run code or embed content where a link is followed, so no link may use them. */
export const UNSAFE_SCHEMES = ["javascript", "data", "vbscript"]

/** A link's scheme: its start up to the first `:` that comes before any `/`, `?` or `#`. */
export const SCHEME_PREFIX_PATTERN = /^([a-z][a-z0-9+.-]*):/i

/** The schemes whose links name a host after `//`. */
export const HOST_SCHEMES = ["http", "https"]

/** A host after `//`, up to the path, the query or the fragment. */
export const HOST_PATTERN = /^\/\/[^/?#]+/
