/**
 * Formats a suffixed form of a value, which a unique column takes when the value is taken.
 *
 * @param base - The value wanted, such as `soup`.
 * @param suffix - The number after it, from 2.
 * @returns Such as `soup-2`.
 */
export const formatSuffixedValue = (base: string, suffix: number): string =>
  `${base}-${suffix}`

/**
 * Formats the `$like` pattern that finds every suffixed form of a value.
 *
 * @param base - The value wanted, such as `soup`.
 * @returns Such as `soup-%`.
 */
export const formatSuffixedPattern = (base: string): string => `${base}-%`
