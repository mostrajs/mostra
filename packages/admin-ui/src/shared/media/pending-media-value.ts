/** The start of the value a chosen file holds in the form until a save uploads it. */
const PENDING_PREFIX = "pending:"

/** The whole value of a chosen file: the prefix and a UUID. */
const PENDING_VALUE = new RegExp(
  `^${PENDING_PREFIX}[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$`
)

/**
 * Makes the value a chosen file holds in its field until a save uploads it.
 *
 * @returns A value no stored id or URL can take.
 */
export const buildPendingMediaValue = (): string =>
  `${PENDING_PREFIX}${crypto.randomUUID()}`

/**
 * Tells whether a field's value is a chosen file not uploaded yet. A text an editor typed may start with
 * the same prefix, so the whole value is checked.
 *
 * @param value - The value.
 * @returns Whether it is the value of a chosen file.
 */
export const isPendingMediaValue = (value: unknown): value is string =>
  typeof value === "string" && PENDING_VALUE.test(value)
