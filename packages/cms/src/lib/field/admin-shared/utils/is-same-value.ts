import { isPlainObject } from "../../../../shared/object/is-plain-object"

/**
 * Compares two values by content: primitives as they are, dates by their time, lists item by item and
 * plain objects key by key.
 *
 * @param first - One value.
 * @param second - The other.
 * @returns Whether they hold the same content.
 */
export const isSameValue = (first: unknown, second: unknown): boolean => {
  if (Object.is(first, second)) {
    return true
  }

  if (first instanceof Date && second instanceof Date) {
    return first.getTime() === second.getTime()
  }

  if (Array.isArray(first) && Array.isArray(second)) {
    return (
      first.length === second.length &&
      first.every((item, index) => isSameValue(item, second[index]))
    )
  }

  if (isPlainObject(first) && isPlainObject(second)) {
    const keys = Object.keys(first)

    return (
      keys.length === Object.keys(second).length &&
      keys.every(
        (key) =>
          Object.prototype.hasOwnProperty.call(second, key) &&
          isSameValue(first[key], second[key])
      )
    )
  }

  return false
}
