import type { RelationshipMetadata } from "@medusajs/framework/types"
import type { RelationType } from "../admin-shared/types/model-description"
import type { DmlModel } from "../../config"

export type ParsedProperty = {
  fieldName: string
  dataType: { name: string; options?: Record<string, unknown> }
  nullable: boolean
  defaultValue?: unknown
  indexes?: { type: string }[]
}

/** A relation as its `parse` answers it: Medusa's metadata, the model it points at returned by `entity`. */
export type ParsedRelation = RelationshipMetadata & {
  type: RelationType
  nullable: boolean
  entity: () => DmlModel
}
