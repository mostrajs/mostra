import { Spinner } from "@medusajs/icons"

/**
 * Shows in the middle of a page that its content is loading.
 */
export const PageLoader = () => (
  <div className="flex justify-center py-16">
    <Spinner className="text-ui-fg-interactive animate-spin" />
  </div>
)
