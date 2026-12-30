/** The start of the value a chosen file holds in the form until a save uploads it. */
const PENDING_PREFIX = "pending:"

/** The whole value of a chosen file: the prefix and a UUID. */
const PENDING_VALUE = new RegExp(
  `^${PENDING_PREFIX}[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$`
)

/** The bytes of a UUID, and its text as groups of hexadecimal digits. */
const UUID_BYTES = 16
const UUID_GROUPS = /^(.{8})(.{4})(.{4})(.{4})(.{12})$/

/**
 * Builds a random UUID. `crypto.randomUUID` is missing in a page opened over HTTP from another computer, and
 * `crypto.getRandomValues` works there too.
 *
 * @returns The UUID.
 */
const buildUuid = (): string => {
  const bytes = crypto.getRandomValues(new Uint8Array(UUID_BYTES))

  // The version and the variant of a random UUID.
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80

  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .replace(UUID_GROUPS, "$1-$2-$3-$4-$5")
}

/**
 * Makes the value a chosen file holds in its field until a save uploads it.
 *
 * @returns A value no stored id or URL can take.
 */
export const buildPendingMediaValue = (): string =>
  `${PENDING_PREFIX}${buildUuid()}`

/**
 * Tells whether a field's value is a chosen file not uploaded yet. A text an editor typed may start with
 * the same prefix, so the whole value is checked.
 *
 * @param value - The value.
 * @returns Whether it is the value of a chosen file.
 */
export const isPendingMediaValue = (value: unknown): value is string =>
  typeof value === "string" && PENDING_VALUE.test(value)
