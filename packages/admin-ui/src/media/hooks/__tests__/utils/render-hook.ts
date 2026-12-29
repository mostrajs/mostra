import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"

/**
 * Calls a hook inside a component and gives what it returned. The component is rendered to a text, once and
 * without a DOM, so no effect runs.
 *
 * @param callHook - Calls the hook.
 * @returns What the hook returned.
 */
export const renderHook = <TReturned>(callHook: () => TReturned): TReturned => {
  const returned: TReturned[] = []

  /**
   * Calls the hook and draws nothing.
   *
   * @returns Nothing to draw.
   */
  const HookCaller = () => {
    returned.push(callHook())

    return null
  }

  renderToStaticMarkup(createElement(HookCaller))

  return returned[0]
}
