import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"
import { LayoutNodeType } from "../../../../src/shared/layout/constants/layout-node-type"
import {
  FAILING_FIELD_COMPONENT,
  MISSING_FIELD_COMPONENT,
  TEST_FIELD_COMPONENT,
} from "../constants/extensions"

/**
 * Puts the product page's origin and its materials, a list, in one component of the host, which draws their
 * inputs and their errors itself. Its weight and its finish are in a component that nobody registers, and its
 * ratings in one that throws.
 *
 * @param productPage - The product page's config.
 * @returns The config with the component.
 */
export const buildProductPageWithComponent = (
  productPage: CollectionConfig
): CollectionConfig => ({
  ...productPage,
  admin: {
    ...productPage.admin,
    sections: [
      { key: "product", label: "Product", fields: ["product_id"] },
      {
        key: "specification",
        label: "Specification",
        fields: [
          {
            type: LayoutNodeType.COMPONENT,
            component: TEST_FIELD_COMPONENT,
            fields: ["origin", "materials"],
          },
          {
            type: LayoutNodeType.COMPONENT,
            component: MISSING_FIELD_COMPONENT,
            label: "Shipping",
            fields: ["weight", "finish"],
          },
          {
            type: LayoutNodeType.COMPONENT,
            component: FAILING_FIELD_COMPONENT,
            label: "Ratings",
            fields: ["durability", "comfort"],
          },
        ],
      },
      { key: "content", label: "Content", fields: [], areas: ["sections"] },
    ],
  },
})
