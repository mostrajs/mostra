import { defineLayoutConfig } from "@medusajs/admin-sdk"
import { TwoColumnLayout } from "../cms/two-column-layout"
import { ColumnPosition } from "../../shared/layout/constants/column-position"

export const config = defineLayoutConfig({
  id: "cms:two-column",
  sections: [
    { id: ColumnPosition.MAIN, ordering: "list" },
    { id: ColumnPosition.SIDE, ordering: "list" },
  ],
})

export default TwoColumnLayout
