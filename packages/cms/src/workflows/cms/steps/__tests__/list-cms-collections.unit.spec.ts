import { TEST_CONTENT_MODULE } from "../../../../../integration-tests/modules/test-content"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import {
  buildTestEditor,
  TEST_EDITOR_NAME,
} from "../../../../lib/__tests__/utils/build-test-editor"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { listCmsCollectionsStep } from "../list-cms-collections"
import type { LayoutSectionConfig } from "../../../../lib/config/admin-shared/types/layout"
import type { Config } from "../../../../lib/config/types/config"
import type { CollectionWithCount } from "../../types/collection"
import type { ListCmsCollectionsInput } from "../list-cms-collections"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"
import { EditMode } from "../../../../lib/config/admin-shared/constants/edit-mode"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds the test module's service with its counting method.
 *
 * @param count - The number of posts the method reports.
 * @returns The service.
 */
const createTestModuleService = (count: number) => ({
  listAndCountTestPosts: jest.fn(async () => [[{ id: "tpost_1" }], count]),
  listAndCountTestPostTags: jest.fn(async () => [[], 0]),
  listAndCountTestSiteSettings: jest.fn(async () => [[], 0]),
  listAndCountTestMenuLinks: jest.fn(async () => [[], 0]),
  listAndCountTestFooters: jest.fn(async () => [[], 0]),
  listAndCountTestPages: jest.fn(async () => [[], 0]),
  listAndCountTestProductPages: jest.fn(async () => [[], 0]),
  listAndCountTestProductSettings: jest.fn(async () => [[], 0]),
  listAndCountTestPostAuthors: jest.fn(async () => [[], 0]),
})

/**
 * Runs the step with a container holding the CMS module and the test module.
 *
 * @param contentService - The test module's service.
 * @param config - The config the CMS module holds; the test config when left out.
 * @param translatableFields - The fields Medusa's translation settings list per model; none by default.
 * @returns The step's output.
 */
const runStep = async (
  contentService: ReturnType<typeof createTestModuleService>,
  config?: Config,
  translatableFields: Record<string, string[]> = {}
): Promise<CollectionWithCount[]> => {
  const dependencies: Record<string, unknown> = {
    [CMS_MODULE]: buildTestCmsModule(config ?? buildTestConfig()),
    [TEST_CONTENT_MODULE]: contentService,
  }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName in dependencies) {
        return dependencies[registrationName]
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsCollectionsStep as unknown as (
    input: ListCmsCollectionsInput,
    context: { container: typeof container }
  ) => Promise<{ output: CollectionWithCount[] }>

  return (
    await invoke({ translatable_fields: translatableFields }, { container })
  ).output
}

describe("listCmsCollectionsStep", () => {
  it("returns each collection with its document count", async () => {
    const [post] = await runStep(createTestModuleService(3))

    expect(post).toMatchObject({
      slug: "post",
      labels: { singular: "Post", plural: "Posts" },
      drafts: true,
      singleton: false,
      inStore: true,
      admin: {
        useAsTitle: "title",
        edit: EditMode.PAGE,
        table: {
          columns: [
            { field: "title" },
            { system: "mostra_status" },
            { system: "updated_at" },
          ],
        },
      },
      count: 3,
    })
    expect(post.fields.map(({ name }) => name)).toContain("title")
  })

  it("gives a richtext field its editor's name and settings without the format, in a block too", async () => {
    const config = buildTestConfig()
    config.editor = buildTestEditor({ maxLines: 3 })

    const [post] = await runStep(createTestModuleService(0), config)
    const imageText = post.blocks.find(({ slug }) => slug === "image_text")

    for (const { fields } of [post, imageText!]) {
      const body = fields.find(({ name }) => name === "body")

      expect(body).toMatchObject({
        editor: TEST_EDITOR_NAME,
        editorSettings: { maxLines: 3 },
      })
      expect(body).not.toHaveProperty("format")
    }
  })

  it("leaves the service key and the area link out of the projection", async () => {
    const [post] = await runStep(createTestModuleService(0))

    expect(post).not.toHaveProperty("key")
    expect(post).not.toHaveProperty("areaLink")
  })

  it("returns each collection's areas with the slugs of their block types", async () => {
    const [post] = await runStep(createTestModuleService(0))

    expect(post.areas).toEqual([
      {
        name: "sections",
        label: "Sections",
        blocks: ["card_grid", "image_text"],
      },
    ])
  })

  it("describes each block type its areas reach with its fields, areas and sections, without its key, relation and functions", async () => {
    const [post] = await runStep(createTestModuleService(0))

    expect(post.blocks).toEqual([
      expect.objectContaining({
        slug: "card_grid",
        labels: { singular: "Card grid", plural: "Card grids" },
        areas: [
          { name: "items", label: "Items", blocks: ["card", "card_grid"] },
        ],
        admin: { sections: [] },
      }),
      expect.objectContaining({ slug: "image_text", areas: [] }),
      // Reached only through the card grid's area.
      expect.objectContaining({ slug: "card" }),
    ])
    expect(post.blocks[0].fields.map(({ name }) => name)).toEqual(["title"])
    expect(post.blocks[0]).not.toHaveProperty("key")
    expect(post.blocks[0]).not.toHaveProperty("relation")
    expect(post.blocks[0]).not.toHaveProperty("slugTransforms")
    expect(post.blocks[0]).not.toHaveProperty("validation")
    expect(post.blocks[0]).not.toHaveProperty("areaColumn")
  })

  it("requires a block's publish field at every save without drafts, and at a publish with them", async () => {
    const collections = await runStep(createTestModuleService(0))
    /**
     * Lists the fields a collection's card has.
     *
     * @param slug - The collection's slug.
     * @returns The fields.
     */
    const listCardFields = (slug: string) =>
      collections
        .find((collection) => collection.slug === slug)!
        .blocks.find((block) => block.slug === "card")!.fields

    expect(listCardFields("footer")).toContainEqual(
      expect.objectContaining({ name: "title", required: "always" })
    )
    expect(listCardFields("post")).toContainEqual(
      expect.objectContaining({ name: "title", required: "publish" })
    )
  })

  it("describes a block type once when several areas allow it", async () => {
    const config = buildTestConfig()
    config.collections[0].areas!.extras = {
      label: "Extras",
      blocks: ["image_text", "card_grid"],
    }
    ;(
      config.collections[0].admin.sections.find(
        ({ key }) => key === "content"
      ) as LayoutSectionConfig
    ).areas!.push("extras")

    const [post] = await runStep(createTestModuleService(0), config)

    expect(post.areas.map(({ name }) => name)).toEqual(["sections", "extras"])
    expect(post.blocks.map(({ slug }) => slug)).toEqual([
      "card_grid",
      "image_text",
      "card",
    ])
  })

  it("carries what a save checks together, without the columns the model requires", async () => {
    const collections = await runStep(createTestModuleService(0))
    const settings = collections.find(({ slug }) => slug === "site_settings")!

    expect(settings.validationScopes).toEqual([
      { names: ["title"] },
      { names: ["announcement", "featured_post_id"] },
    ])
    expect(settings).not.toHaveProperty("requiredColumns")
  })

  it("carries how deep the areas may nest", async () => {
    const config = buildTestConfig()
    config.maxDepth = 2

    const [post] = await runStep(createTestModuleService(0), config)

    expect(post.maxDepth).toBe(2)
  })

  it("carries a relationship's kind, its target and the hook that draws it", async () => {
    const config = buildTestConfig()
    const settingsConfig = config.collections.find(
      ({ slug }) => slug === "site_settings"
    )!
    settingsConfig.fields!.featured_post_id = {
      type: FieldType.RELATIONSHIP,
      relationTo: "post",
      label: "Featured post",
      options: { hook: "posts" },
    }

    const collections = await runStep(createTestModuleService(0), config)
    const settings = collections.find(({ slug }) => slug === "site_settings")!

    expect(
      settings.fields.find(({ name }) => name === "featured_post_id")
    ).toMatchObject({
      kind: FieldType.RELATIONSHIP,
      relationTo: "post",
      options: { hook: "posts" },
    })
  })

  it("counts through the generated method, reading one id", async () => {
    const contentService = createTestModuleService(0)

    await runStep(contentService)

    expect(contentService.listAndCountTestPosts).toHaveBeenCalledWith(
      {},
      { take: 1, select: ["id"] }
    )
  })

  it("marks a field translatable only when its column is and Medusa's settings of its model list it", async () => {
    const collections = await runStep(createTestModuleService(0), undefined, {
      test_post: ["title", "slug"],
      test_card: ["title"],
    })
    const post = collections.find(({ slug }) => slug === "post")!
    const findPostField = (name: string) =>
      post.fields.find((field) => field.name === name)!
    const card = post.blocks.find(({ slug }) => slug === "card")!
    const cardGrid = post.blocks.find(({ slug }) => slug === "card_grid")!

    expect(findPostField("title").translatable).toBe(true)
    // Listed by the settings, but its column is not marked `.translatable()`.
    expect(findPostField("slug").translatable).toBe(false)
    expect(card.fields.find(({ name }) => name === "title")!.translatable).toBe(
      true
    )
    // Marked `.translatable()`, but the settings list no field of its model.
    expect(
      cardGrid.fields.find(({ name }) => name === "title")!.translatable
    ).toBe(false)
  })
})
