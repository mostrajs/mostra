/**
 * Finds where Tab moves the focus when it has to stay among some elements: from the last one forwards
 * to the first, and from the first one backwards to the last. Between them Tab keeps its own order,
 * so nothing is returned.
 *
 * @param focusables - The elements the focus stays among, in the page's order.
 * @param active - The element that holds the focus.
 * @param backwards - Whether Shift is held, which moves the focus backwards.
 * @returns The element to focus instead of the next one, or `undefined` when Tab can move on its own.
 */
export const findLoopedFocus = <TElement>(
  focusables: TElement[],
  active: TElement | null,
  backwards: boolean
): TElement | undefined => {
  if (focusables.length === 0) {
    return undefined
  }

  const first = focusables[0]
  const last = focusables[focusables.length - 1]
  const isAmong = active !== null && focusables.includes(active)

  if (backwards) {
    return !isAmong || active === first ? last : undefined
  }

  return !isAmong || active === last ? first : undefined
}
