import { useState } from "react"

/**
 * Holds a form back until what it opens with was read after its page opened, as the query cache may keep
 * an older answer. Once the form is open, it stays open: a later read replaces the value, and while one
 * loads the last value is kept.
 *
 * @param key - What the form edits, such as the document's id. Another key opens another form, which waits
 * until `value` is there and fresh.
 * @param value - What the query has now, the same reference while its content is the same, or `undefined`
 * while it loads.
 * @param isFresh - Whether the value was read after the page opened.
 * @returns The value for the form, or `undefined` while the form has to wait.
 */
export const useFreshRead = <Value>(
  key: string | undefined,
  value: Value | undefined,
  isFresh: boolean
): Value | undefined => {
  const [opened, setOpened] = useState<{ key?: string; value: Value }>()
  const kept = opened?.key === key ? opened?.value : undefined
  const latest =
    value !== undefined && (isFresh || kept !== undefined) ? value : kept

  // Set while rendering, as React advises for a value kept from an earlier render.
  if (latest !== undefined && latest !== kept) {
    setOpened({ key, value: latest })
  }

  return latest
}
