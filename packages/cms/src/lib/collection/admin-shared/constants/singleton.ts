/**
 * The message of a create in a singleton that holds its document already. The server writes it, and the Admin
 * recognizes a refused first save by it. It names no collection: a label may be a translation key.
 */
export const SINGLETON_EXISTS_MESSAGE =
  "This collection holds one document, which already exists. Edit it instead."

/** What the key of a singleton's section may have, as the section's address names it. */
export const SINGLETON_SECTION_KEY_FORMAT = /^[a-z0-9_-]+$/
