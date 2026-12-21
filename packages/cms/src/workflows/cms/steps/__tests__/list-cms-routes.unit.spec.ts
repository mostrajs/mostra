import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import type { RegistryRoute } from "../../../../lib/registry/admin-shared/types/route"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import { listCmsRoutesStep } from "../list-cms-routes"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Runs the step with a container holding the CMS module and the test config.
 *
 * @returns The step's output.
 */
const runStep = async (): Promise<RegistryRoute[]> => {
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(buildTestConfig())
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = listCmsRoutesStep as unknown as (
    input: void,
    context: { container: typeof container }
  ) => Promise<{ output: RegistryRoute[] }>

  return (await invoke(undefined, { container })).output
}

describe("listCmsRoutesStep", () => {
  it("answers the test config's routes in the tree's order, each named and with its collections, the links beside the settings", async () => {
    const routes = await runStep()

    expect(
      routes.map(({ slug, label, collections, parent, children }) => ({
        slug,
        label,
        collections: collections.map(({ collection }) => collection),
        parent,
        children,
      }))
    ).toEqual([
      {
        slug: "post",
        label: "Posts",
        collections: ["post"],
        parent: undefined,
        children: ["post_author", "post_tag"],
      },
      {
        slug: "post_author",
        label: "Authors",
        collections: ["post_author"],
        parent: "post",
        children: [],
      },
      {
        slug: "post_tag",
        label: "Tags",
        collections: ["post_tag"],
        parent: "post",
        children: [],
      },
      {
        slug: "site_settings",
        label: "Settings",
        collections: ["site_settings", "menu_link"],
        parent: undefined,
        children: [],
      },
      {
        slug: "footer",
        label: "Footer",
        collections: ["footer"],
        parent: undefined,
        children: [],
      },
      {
        slug: "page",
        label: "Pages",
        collections: ["page"],
        parent: undefined,
        children: [],
      },
      {
        slug: "product_page",
        label: "Product pages",
        collections: ["product_page"],
        parent: undefined,
        children: ["product_settings"],
      },
      {
        slug: "product_settings",
        label: "Product settings",
        collections: ["product_settings"],
        parent: "product_page",
        children: [],
      },
    ])
  })
})
