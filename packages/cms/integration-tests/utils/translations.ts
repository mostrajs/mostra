import type {
  ITranslationModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import {
  batchTranslationSettingsWorkflow,
  batchTranslationsWorkflow,
} from "@medusajs/medusa/core-flows"

/** A row's German translation: the row's id, its model's reference and its translated fields. */
export type TranslationInput = {
  id: string
  reference: string
  translations: Record<string, unknown>
}

/**
 * Creates German translations through Medusa's workflow, as its Admin screen does.
 *
 * @param container - The test app's container.
 * @param inputs - Each row's id, its model's reference and its translated fields.
 * @returns The translations created, with their ids.
 */
export const createGermanTranslations = async (
  container: MedusaContainer,
  inputs: TranslationInput[]
) => {
  const create = inputs.map(({ id, reference, translations }) => ({
    reference_id: id,
    reference,
    locale_code: "de-DE",
    translations,
  }))
  const { result } = await batchTranslationsWorkflow(container).run({
    input: { create, update: [], delete: [] },
  })

  return result.created
}

/**
 * Changes the translation settings of a model through Medusa's workflow, as its Admin screen does.
 *
 * @param container - The test app's container.
 * @param entityType - The model's reference, such as `test_post`.
 * @param update - The fields the settings list, or whether they are on.
 */
export const updateTranslationSettings = async (
  container: MedusaContainer,
  entityType: string,
  update: { fields?: string[]; is_active?: boolean }
) => {
  const [settings] = await container
    .resolve<ITranslationModuleService>(Modules.TRANSLATION)
    .listTranslationSettings({ entity_type: entityType })

  await batchTranslationSettingsWorkflow(container).run({
    input: {
      create: [],
      update: [{ id: settings.id, ...update }],
      delete: [],
    },
  })
}
