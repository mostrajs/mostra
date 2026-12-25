import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { buildTestConfig } from "../../../../lib/__tests__/fixtures"
import { CMS_MODULE } from "../../../../modules/cms"
import { buildTestCmsModule } from "./utils/build-test-cms-module"
import {
  type PrepareCmsVersionSnapshotInput,
  prepareCmsVersionSnapshotStep,
} from "../prepare-cms-version-snapshot"
import type { Config } from "../../../../lib/config/types/config"
import type { PrepareCmsVersionSnapshotOutput } from "../../types/version-snapshot"
import { FieldType } from "../../../../lib/config/admin-shared/constants/field-type"

jest.mock("@medusajs/framework/workflows-sdk", () => {
  const actual = jest.requireActual("@medusajs/framework/workflows-sdk")

  return {
    ...actual,
    createStep: (_nameOrConfig: unknown, invoke: unknown) => invoke,
  }
})

/**
 * Builds a rich text document of one paragraph, as the body of an image with text holds it.
 *
 * @param text - The paragraph's text.
 * @returns The document.
 */
const buildRichText = (text: string) => ({
  root: {
    type: "root",
    children: [{ type: "paragraph", children: [{ type: "text", text }] }],
  },
})

const HOT = buildRichText("Hot")

/**
 * Runs the step on the post collection.
 *
 * @param input - The step's input, past the collection.
 * @param config - The CMS config, or the test config when left out.
 * @returns The step's output and the logger it warned through.
 */
const runStep = async (
  input: Omit<PrepareCmsVersionSnapshotInput, "collection">,
  config?: Config
) => {
  const logger = { warn: jest.fn() }
  const container = {
    resolve: jest.fn((registrationName: string) => {
      if (registrationName === CMS_MODULE) {
        return buildTestCmsModule(config ?? buildTestConfig())
      }
      if (registrationName === ContainerRegistrationKeys.LOGGER) {
        return logger
      }
      throw new Error(`Unexpected dependency: ${registrationName}`)
    }),
  }
  const invoke = prepareCmsVersionSnapshotStep as unknown as (
    stepInput: PrepareCmsVersionSnapshotInput,
    context: { container: typeof container }
  ) => Promise<{ output: PrepareCmsVersionSnapshotOutput }>

  const { output } = await invoke(
    { collection: "post", ...input },
    { container }
  )

  return { ...output, logger }
}

describe("prepareCmsVersionSnapshotStep", () => {
  it("keeps the editable fields only, a date as JSON stores it", async () => {
    const { snapshot } = await runStep({
      document: {
        id: "tpost_1",
        mostra_status: "published",
        created_at: new Date(),
        title: "Soup",
        extra: { hidden: true },
        published_on: new Date("2026-11-09T10:00:00.000Z"),
      },
    })

    expect(snapshot).toEqual({
      title: "Soup",
      published_on: "2026-11-09T10:00:00.000Z",
    })
  })

  it("names the fields that differ from the previous version, a date read back equal", async () => {
    const { changed_fields } = await runStep({
      document: {
        title: "Bean stew",
        notes: "Simmer",
        published_on: new Date("2026-11-09T10:00:00.000Z"),
      },
      previous: {
        title: "Soup",
        notes: "Simmer",
        published_on: "2026-11-09T10:00:00.000Z",
        reading_time: 4,
      },
    })

    expect(changed_fields).toEqual(["title", "reading_time"])
  })

  it("counts nothing as changed without a previous version", async () => {
    const { changed_fields } = await runStep({ document: { title: "Soup" } })

    expect(changed_fields).toEqual([])
  })

  it("logs the keys a restored snapshot loses to the current config", async () => {
    const { snapshot, logger } = await runStep({
      document: { title: "Soup", subtitle: "Old" },
      restored: true,
    })

    expect(snapshot).toEqual({ title: "Soup" })
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining("left out subtitle")
    )
  })

  it("leaves out the fields and areas the config no longer has, in blocks too, without a log", async () => {
    const { snapshot, logger } = await runStep({
      document: {
        title: "Soup",
        subtitle: "Old",
        aside: [{ id: "tcgrid_2", mostra_block_type: "card_grid" }],
        sections: [
          {
            id: "tcgrid_1",
            mostra_block_type: "card_grid",
            title: "Chop",
            color: "red",
            notes: [{ id: "tcard_1", mostra_block_type: "card" }],
            items: [
              {
                id: "tcard_2",
                mostra_block_type: "card",
                title: "Sharp",
                color: "red",
              },
            ],
          },
        ],
      },
    })

    expect(snapshot).toEqual({
      title: "Soup",
      sections: [
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          title: "Chop",
          items: [{ id: "tcard_2", mostra_block_type: "card", title: "Sharp" }],
        },
      ],
    })
    expect(logger.warn).not.toHaveBeenCalled()
  })

  it("keeps a block whose type its area no longer allows, with its id and type only", async () => {
    const { snapshot } = await runStep({
      document: {
        sections: [
          { id: "tcard_1", mostra_block_type: "card", title: "Sharp" },
        ],
      },
    })

    expect(snapshot.sections).toEqual([
      { id: "tcard_1", mostra_block_type: "card" },
    ])
  })

  describe("areas", () => {
    const stored = {
      title: "Soup",
      sections: [
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          title: "Chop",
          mostra_rank: 0,
          mostra_area_id: "tarea_1",
          created_at: new Date(),
        },
        {
          id: "timgtx_1",
          mostra_block_type: "image_text",
          body: JSON.stringify(HOT),
          mostra_rank: 1,
          mostra_area_id: "tarea_1",
          mostra_allowed: false,
        },
      ],
    }

    it("keeps each block as a body holds it, without its rank, area and timestamps", async () => {
      const { snapshot } = await runStep({ document: stored })

      expect(snapshot.sections).toEqual([
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
        { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
      ])
    })

    it("keeps a block a draft added without an id", async () => {
      const { snapshot } = await runStep({
        document: {
          sections: [{ mostra_block_type: "card_grid", title: "Serve" }],
        },
      })

      expect(snapshot.sections).toEqual([
        { mostra_block_type: "card_grid", title: "Serve" },
      ])
    })

    it("counts an area as changed when its blocks differ, and not when they match", async () => {
      const changed = await runStep({
        document: {
          title: "Soup",
          sections: [
            { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
          ],
        },
        previous: stored,
      })
      const unchanged = await runStep({
        document: {
          title: "Soup",
          sections: [
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
            { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
          ],
        },
        previous: stored,
      })

      expect(changed.changed_fields).toEqual(["sections"])
      expect(unchanged.changed_fields).toEqual([])
    })

    it("leaves out of a restored snapshot a block whose type its area no longer allows, logged once", async () => {
      const { snapshot, logger } = await runStep({
        document: {
          title: "Soup",
          sections: [
            { id: "tvid_1", mostra_block_type: "video", url: "x" },
            { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
            { id: "tvid_2", mostra_block_type: "video", url: "y" },
          ],
        },
        restored: true,
      })

      expect(snapshot.sections).toEqual([
        { id: "tcgrid_1", mostra_block_type: "card_grid", title: "Chop" },
      ])
      expect(logger.warn).toHaveBeenCalledTimes(1)
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("sections.0 (video), sections.2 (video)")
      )
    })

    it("keeps a card grid's items as a body holds them, and counts the area when a card changes", async () => {
      const buildCardGrid = (title: string) => ({
        id: "tcgrid_1",
        mostra_block_type: "card_grid",
        title: "Chop",
        mostra_rank: 0,
        mostra_area_id: "tarea_1",
        items: [
          {
            id: "tcard_1",
            mostra_block_type: "card",
            title,
            mostra_rank: 0,
            mostra_area_id: "tarea_2",
          },
        ],
      })

      const { snapshot, changed_fields } = await runStep({
        document: { title: "Soup", sections: [buildCardGrid("Blunt")] },
        previous: { title: "Soup", sections: [buildCardGrid("Sharp")] },
      })

      expect(snapshot.sections).toEqual([
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          title: "Chop",
          items: [{ id: "tcard_1", mostra_block_type: "card", title: "Blunt" }],
        },
      ])
      expect(changed_fields).toEqual(["sections"])
    })

    it("leaves out of a restored snapshot a block its area no longer allows, at its path", async () => {
      const { snapshot, logger } = await runStep({
        document: {
          sections: [
            {
              id: "tcgrid_1",
              mostra_block_type: "card_grid",
              items: [
                { id: "timgtx_1", mostra_block_type: "image_text", body: HOT },
                { id: "tcard_1", mostra_block_type: "card", title: "Sharp" },
              ],
            },
          ],
        },
        restored: true,
      })

      expect(snapshot.sections).toEqual([
        {
          id: "tcgrid_1",
          mostra_block_type: "card_grid",
          items: [{ id: "tcard_1", mostra_block_type: "card", title: "Sharp" }],
        },
      ])
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining("sections.0.items.0 (image_text)")
      )
    })
  })
})

describe("prepareCmsVersionSnapshotStep, on rich text", () => {
  const config = buildTestConfig()
  config.collections[0].fields!.cover = {
    type: FieldType.RICHTEXT,
    label: "Body",
  }
  config.blocks!.find(({ slug }) => slug === "image_text")!.fields!.body = {
    type: FieldType.RICHTEXT,
    label: "Body",
  }
  const document = {
    root: {
      type: "root",
      children: [
        { type: "paragraph", children: [{ type: "text", text: "Hot" }] },
      ],
    },
  }
  const empty = {
    root: { type: "root", children: [{ type: "paragraph", children: [] }] },
  }

  it("stores a rich text as its document, a row's JSON parsed and an empty one as null", async () => {
    const { snapshot } = await runStep(
      {
        document: {
          title: "Soup",
          cover: JSON.stringify(document),
          sections: [
            { id: "timgtx_1", mostra_block_type: "image_text", body: empty },
          ],
        },
      },
      config
    )

    expect(snapshot).toEqual({
      title: "Soup",
      cover: document,
      sections: [
        { id: "timgtx_1", mostra_block_type: "image_text", body: null },
      ],
    })
  })

  it("counts no change when a body sends the document a stored row holds as JSON", async () => {
    const { changed_fields } = await runStep(
      {
        document: {
          title: "Soup",
          cover: document,
          sections: [
            { id: "timgtx_1", mostra_block_type: "image_text", body: document },
          ],
        },
        previous: {
          title: "Soup",
          cover: JSON.stringify(document),
          sections: [
            {
              id: "timgtx_1",
              mostra_block_type: "image_text",
              body: JSON.stringify(document),
            },
          ],
        },
      },
      config
    )

    expect(changed_fields).toEqual([])
  })

  it("counts an empty document as no change from null, and a new text as one", async () => {
    const { changed_fields } = await runStep(
      {
        document: { title: "Soup", cover: empty },
        previous: { title: "Soup", cover: null },
      },
      config
    )
    const changed = await runStep(
      {
        document: { title: "Soup", cover: document },
        previous: { title: "Soup", cover: null },
      },
      config
    )

    expect(changed_fields).toEqual([])
    expect(changed.changed_fields).toEqual(["cover"])
  })
})

describe("prepareCmsVersionSnapshotStep, on the order of keys", () => {
  it("counts no change when a previous snapshot holds a document's keys in another order, as jsonb gives them", async () => {
    const document = {
      root: {
        type: "root",
        children: [
          { type: "paragraph", children: [{ type: "text", text: "a" }] },
        ],
      },
    }
    const reordered = {
      root: {
        children: [
          { children: [{ text: "a", type: "text" }], type: "paragraph" },
        ],
        type: "root",
      },
    }

    const { changed_fields } = await runStep({
      document: {
        title: "Soup",
        body: document,
        sections: [
          { id: "timgtx_1", mostra_block_type: "image_text", body: document },
        ],
      },
      previous: {
        title: "Soup",
        body: reordered,
        sections: [
          { id: "timgtx_1", mostra_block_type: "image_text", body: reordered },
        ],
      },
    })

    expect(changed_fields).toEqual([])
  })
})
