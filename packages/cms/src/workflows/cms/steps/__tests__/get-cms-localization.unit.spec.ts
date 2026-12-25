import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { Config } from "../../../../lib/config/types/config"
import { CMS_MODULE } from "../../../../modules/cms"
import type { CmsLocalization } from "../../types/localization"
import { getCmsLocalizationStep } from "../get-cms-localization"
import { buildTestCmsModule } from "./utils/build-test-cms-module"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

type RunOptions = {
  /** The config the CMS module holds; the test config when left out. */
  config?: Config
  /** The store Query answers; one store with no locale by default. */
  stores?: unknown[]
  /** What the Translation module's settings answer; no module when `null`. */
  translatableFields?: Record<string, string[]> | null
  /** The columns the Translation module's settings leave out. */
  hiddenFields?: Record<string, string[]>
}

/**
 * Runs the step with a container holding the CMS module, Query and the Translation module.
 *
 * @param options - The config, the stores, the translation settings and the fields they leave out.
 * @returns The step's output, and Query's mock.
 */
const runStep = async ({
  config = buildTestConfig(),
  stores = [{ id: "store_1", supported_locales: [] }],
  translatableFields = {},
  hiddenFields = {},
}: RunOptions = {}) => {
  const query = { graph: jest.fn(async () => ({ data: stores })) }
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(config),
    [ContainerRegistrationKeys.QUERY]: query,
  }

  if (translatableFields) {
    dependencies[Modules.TRANSLATION] = {
      getTranslatableFields: jest.fn(async () => translatableFields),
      getInactiveTranslatableFields: jest.fn(async () => hiddenFields),
    }
  }

  const container = {
    resolve: jest.fn(
      (name: string, options?: { allowUnregistered?: boolean }) => {
        if (name in dependencies) {
          return dependencies[name]
        }
        if (options?.allowUnregistered) {
          return undefined
        }
        throw new Error(`Unexpected dependency: ${name}`)
      }
    ),
  }
  const invoke = getCmsLocalizationStep as unknown as (
    input: void,
    context: { container: typeof container }
  ) => Promise<{ output: CmsLocalization }>

  return { output: (await invoke(undefined, { container })).output, query }
}

/**
 * Builds a config of the authors alone, whose model has no translatable column, so it needs no base
 * language.
 *
 * @returns The config.
 */
const buildConfigWithoutTranslations = (): Config => {
  const { module, collections } = buildTestConfig()
  const authors = collections.find(({ slug }) => slug === "post_author")!

  return { module, collections: [authors] }
}

describe("getCmsLocalizationStep", () => {
  it("reads the base language, the store's locales and Medusa's translation settings", async () => {
    const { output, query } = await runStep({
      stores: [
        {
          id: "store_1",
          supported_locales: [
            { locale_code: "en-US" },
            { locale_code: "de-DE" },
          ],
        },
      ],
      translatableFields: { test_post: ["title"] },
      hiddenFields: { test_card: ["title"] },
    })

    expect(output).toEqual({
      default_locale: "en-US",
      store_locales: ["en-US", "de-DE"],
      translatable_fields: { test_post: ["title"] },
      hidden_fields: { test_card: ["title"] },
    })
    expect(query.graph).toHaveBeenCalledWith({
      entity: "store",
      fields: ["id", "supported_locales.locale_code"],
      pagination: { take: 1 },
    })
  })

  it("spells the store's locales as normalizeLocale does", async () => {
    const { output } = await runStep({
      stores: [
        { id: "store_1", supported_locales: [{ locale_code: "de-de" }] },
      ],
    })

    expect(output.store_locales).toEqual(["de-DE"])
  })

  it("names no base language and no locale for a config and a store without them", async () => {
    const { output } = await runStep({
      config: buildConfigWithoutTranslations(),
    })

    expect(output).toEqual({
      default_locale: null,
      store_locales: [],
      translatable_fields: {},
      hidden_fields: {},
    })
  })

  it("reads no translatable field and no hidden one when the Translation module is off", async () => {
    const { output } = await runStep({ translatableFields: null })

    expect(output.translatable_fields).toEqual({})
    expect(output.hidden_fields).toEqual({})
  })
})
