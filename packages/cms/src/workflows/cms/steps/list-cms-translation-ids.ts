import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

export type ListCmsTranslationIdsInput = {
  /** The ids of the rows. */
  reference_ids: string[]
}

/**
 * Reads the ids of a set of rows' translations in every language through Query. Without rows, or
 * without Medusa's Translation module, it reads nothing, so a host that turned the module off sees no
 * change.
 */
export const listCmsTranslationIdsStep = createStep(
  "list-cms-translation-ids",
  async (input: ListCmsTranslationIdsInput, { container }) => {
    const translationService = container.resolve(Modules.TRANSLATION, {
      allowUnregistered: true,
    })

    if (!translationService || !input.reference_ids.length) {
      return new StepResponse<string[]>([])
    }

    const { data } = await container
      .resolve(ContainerRegistrationKeys.QUERY)
      .graph({
        entity: "translation",
        fields: ["id"],
        filters: { reference_id: input.reference_ids },
      })

    return new StepResponse<string[]>(
      (data as { id: string }[]).map(({ id }) => id)
    )
  }
)
