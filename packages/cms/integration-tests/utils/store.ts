import type {
  IApiKeyModuleService,
  MedusaContainer,
} from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { updateStoresWorkflow } from "@medusajs/medusa/core-flows"

/**
 * Creates a publishable API key, which every route under `/store` requires.
 *
 * @param container - The test app's container.
 * @returns Request options carrying the key in its header.
 */
export const createStoreHeaders = async (container: MedusaContainer) => {
  const key = await container
    .resolve<IApiKeyModuleService>(Modules.API_KEY)
    .createApiKeys({
      title: "Store",
      type: "publishable",
      created_by: "test",
    })

  return { headers: { "x-publishable-api-key": key.token } }
}

/**
 * Sets the store's locales through Medusa's workflow, as its Admin screen does.
 *
 * @param container - The test app's container.
 * @param codes - The locale codes.
 */
export const updateStoreLocales = async (
  container: MedusaContainer,
  codes: string[]
) => {
  const [store] = await container
    .resolve(Modules.STORE)
    .listStores({}, { select: ["id"] })

  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_locales: codes.map((locale_code) => ({ locale_code })),
      },
    },
  })
}
