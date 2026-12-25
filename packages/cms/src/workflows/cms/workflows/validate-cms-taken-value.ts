import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { listCmsTakenValuesStep } from "../steps/list-cms-taken-values"
import { buildTakenValueCheck } from "../utils/build-taken-value-check"

export type { ValidateCmsTakenValueOutput } from "../types/taken-values"

export type ValidateCmsTakenValueWorkflowInput = {
  /** The collection's slug. */
  collection: string
  /** The unique column the value is meant for. */
  column: string
  value: string
  /** The document being edited, whose own value is not taken. */
  id?: string
}

/**
 * Tells whether a live document of the collection already holds a value of a unique column, and when
 * it does, suggests the first free `-<n>` form of it, for the Admin to tell an editor before a save.
 *
 * Step order:
 *   1. listCmsTakenValuesStep - reads the taken values among the value and its suffixed forms
 *
 * A column that no unique index covers is never taken. The workflow only reads, so it has nothing to
 * compensate.
 */
export const validateCmsTakenValueWorkflow = createWorkflow(
  "validate-cms-taken-value",
  (input: ValidateCmsTakenValueWorkflowInput) => {
    const document = transform({ input }, ({ input }) => ({
      [input.column]: input.value,
    }))
    const takenValues = listCmsTakenValuesStep({
      collection: input.collection,
      document,
      id: input.id,
    })
    const takenValueCheck = transform(
      { input, takenValues },
      ({ input, takenValues }) =>
        buildTakenValueCheck(takenValues, input.column, input.value)
    )

    return new WorkflowResponse(takenValueCheck)
  }
)
