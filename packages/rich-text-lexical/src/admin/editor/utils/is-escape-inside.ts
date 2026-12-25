/**
 * Answers whether a key press is Escape with the focus inside an element. Focus in a popover the
 * element opened is outside it, as a popover renders in a portal, so that Escape is left to the
 * popover.
 *
 * @param key - The key, as a keyboard event names it.
 * @param target - The element the key was pressed in.
 * @param container - The element the focus has to be inside, or `null` when it is not mounted.
 * @returns Whether the key is Escape and the target sits inside the container.
 */
export const isEscapeInside = (
  key: string,
  target: Node | null,
  container: Node | null
): boolean =>
  key === "Escape" &&
  target !== null &&
  container !== null &&
  container.contains(target)
