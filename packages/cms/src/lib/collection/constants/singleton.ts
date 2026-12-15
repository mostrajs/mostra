/**
 * The message of a create in a singleton that holds its document already, which the server writes and
 * the Admin tells a refused first save by. It names no collection: a label may be a translation key.
 */
export const SINGLETON_EXISTS_MESSAGE =
  "This collection holds one document, which already exists. Edit it instead."

/** What the key of a singleton's section may have, as the section's address names it. */
export const SINGLETON_SECTION_KEY = /^[a-z0-9_-]+$/
