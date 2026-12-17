import { formatWordList } from "../../shared/message/format-word-list"
import { buildConfigError } from "./build-config-error"

/**
 * Checks that a value of the config is one of the texts it takes.
 *
 * @param value - The value, `undefined` when the config leaves it out, which passes.
 * @param allowed - The texts it takes.
 * @param where - The value's place, for the error message: `collection "page": admin "edit"`.
 * @throws When it is none of them.
 */
export const validateAllowedValue = <Value extends string>(
  value: Value | undefined,
  allowed: Value[],
  where: string
): void => {
  if (value !== undefined && !allowed.includes(value)) {
    throw buildConfigError(
      `${where} needs ${formatWordList(
        allowed.map((known) => `"${known}"`),
        "or"
      )}`
    )
  }
}
