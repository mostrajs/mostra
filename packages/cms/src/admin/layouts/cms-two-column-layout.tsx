import { defineLayoutConfig } from "@medusajs/admin-sdk"
import { TwoColumnLayout } from "../cms/two-column-layout"

export const config = defineLayoutConfig({
  id: "cms:two-column",
  sections: [
    { id: "main", ordering: "list" },
    { id: "side", ordering: "list" },
  ],
})

export default TwoColumnLayout
