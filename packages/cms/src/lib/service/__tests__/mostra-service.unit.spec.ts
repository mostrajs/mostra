import { TestRecipe, TestTag } from "../../__tests__/fixtures"
import { MostraService } from "../mostra-service"

type ReadMethod = (
  filters?: Record<string, unknown>,
  config?: Record<string, unknown>
) => Promise<unknown>

/** The class `MostraService` builds over two models. */
const Service = MostraService({ TestRecipe, TestTag })

/**
 * Calls a read method of the class on a service whose model's internal service is a mock, as the
 * container would hold it, so the generated method runs as Medusa built it.
 *
 * @param name - The method's name.
 * @param filters - The read's filters.
 * @param config - The read's config.
 * @returns What the internal service was called with: the filters and the config.
 */
const callRead = async (
  name: string,
  filters?: Record<string, unknown>,
  config?: Record<string, unknown>
) => {
  const internal = {
    list: jest.fn(async () => []),
    listAndCount: jest.fn(async () => [[], 0]),
  }
  const service = {
    baseRepository_: {
      getFreshManager: () => ({}),
      serialize: async (value: unknown) => value,
    },
    __container__: { testRecipeService: internal, testTagService: internal },
  }
  const read = (Service.prototype as unknown as Record<string, ReadMethod>)[
    name
  ]

  await read.call(service, filters, config)

  const [call] = [
    ...internal.list.mock.calls,
    ...internal.listAndCount.mock.calls,
  ]
  const [readFilters, readConfig] = call as unknown as [
    Record<string, unknown>,
    Record<string, unknown>,
  ]

  return { filters: readFilters, config: readConfig }
}

/** The plugin's part of a Query context, keeping a tag's recipes to the published ones. */
const MOSTRA_CONTEXT = {
  mostra: { populateWhere: { recipes: { mostra_status: "published" } } },
}

describe("MostraService", () => {
  it("builds a subclass of MedusaService's class that replaces each model's list and listAndCount methods only", () => {
    expect(Service.prototype).toHaveProperty("retrieveTestRecipe")
    expect(Service.prototype).toHaveProperty("createTestTags")
    expect(Object.getOwnPropertyNames(Service.prototype).sort()).toEqual([
      "constructor",
      "listAndCountTestRecipes",
      "listAndCountTestTags",
      "listTestRecipes",
      "listTestTags",
    ])
  })

  it("hands a read without the plugin's context to the generated method as it is", async () => {
    const filters = { id: "ttag_1", context: { other: true } }
    const config = { select: ["id"], options: { populateWhere: "all" } }

    const read = await callRead("listTestTags", filters, config)

    expect(read).toEqual({ filters, config })
  })

  it("takes the plugin's context out of the filters and adds its conditions to populateWhere", async () => {
    const read = await callRead(
      "listAndCountTestTags",
      { id: "ttag_1", context: MOSTRA_CONTEXT },
      { select: ["id"], options: { strategy: "joined" } }
    )

    expect(read).toEqual({
      filters: { id: "ttag_1" },
      config: {
        select: ["id"],
        options: {
          strategy: "joined",
          populateWhere: { recipes: { mostra_status: "published" } },
        },
      },
    })
  })

  it("keeps the rest of the context and the conditions the config holds, its own keys winning", async () => {
    const read = await callRead(
      "listTestRecipes",
      { context: { ...MOSTRA_CONTEXT, other: true } },
      {
        options: {
          populateWhere: {
            recipes: { mostra_status: "draft", title: "Soup" },
            tags: { name: "Stew" },
          },
        },
      }
    )

    expect(read).toEqual({
      filters: { context: { other: true } },
      config: {
        options: {
          populateWhere: {
            recipes: { mostra_status: "published", title: "Soup" },
            tags: { name: "Stew" },
          },
        },
      },
    })
  })
})
