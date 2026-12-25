import { z } from "@medusajs/framework/zod"
import { buildTestConfig } from "../../../__tests__/fixtures"
import { prepareRegistry } from "../../../registry/definition/prepare-registry"
import { findDocumentErrors } from "../find-document-errors"
import type { Config } from "../../../config/types/config"
import type { DocumentSchemaOptions } from "../../admin-shared/schema/build-document-schema"
import { DocumentSchemaMode } from "../../admin-shared/constants/document-schema-mode"

/** An image with text's body: a rich text document of one paragraph. */
const STIR = {
  root: {
    type: "root",
    children: [
      { type: "paragraph", children: [{ type: "text", text: "Stir" }] },
    ],
  },
}

/** An image with text's rule: an image needs a body that describes it. */
const describedImage = z
  .object({ body: z.unknown(), image: z.string().nullable() })
  .superRefine((imageText, ctx) => {
    if (imageText.image && !imageText.body) {
      ctx.addIssue({
        code: "custom",
        path: ["body"],
        message: "Describe the image",
      })
    }
  })

/**
 * Finds the errors of a post under a config.
 *
 * @param config - The CMS config, its rules set by the test.
 * @param document - The submitted values, with the areas the body holds.
 * @param options - The check's mode, `partial` and `beforeFill`.
 * @returns The errors.
 */
const findPostErrors = (
  config: Config,
  document: Record<string, unknown>,
  options: Partial<Omit<DocumentSchemaOptions, "schemas" | "blockSchemas">> = {}
) => {
  const registry = prepareRegistry(config)

  return findDocumentErrors(
    registry,
    registry.collections.post,
    document,
    options
  )
}

/**
 * Builds the test config with the image with text's rule as the rule of every save or of a publish.
 *
 * @param key - The key of the block's config the rule is under.
 * @returns The config.
 */
const buildConfigWithImageTextRule = (
  key: "serverValidation" | "serverPublishValidation"
): Config => {
  const config = buildTestConfig()
  config.blocks![1][key] = describedImage

  return config
}

describe("findDocumentErrors, on the rules of a model", () => {
  it("refuses a block a rule over two of its fields refuses, at the field under the block", () => {
    expect(
      findPostErrors(buildConfigWithImageTextRule("serverValidation"), {
        notes: "Simmer",
        sections: [
          { mostra_block_type: "image_text", body: STIR, image: "med_1" },
          { mostra_block_type: "image_text", image: "med_2" },
        ],
      })
    ).toEqual([{ path: "sections.1.body", message: "Describe the image" }])
  })

  it("runs a publish rule at a publish only", () => {
    const config = buildConfigWithImageTextRule("serverPublishValidation")
    const document = {
      title: "Soup",
      notes: "Simmer",
      sections: [{ mostra_block_type: "image_text", image: "med_1" }],
    }

    expect(findPostErrors(config, document)).toEqual([])
    expect(
      findPostErrors(config, document, { mode: DocumentSchemaMode.PUBLISH })
    ).toEqual([{ path: "sections.0.body", message: "Describe the image" }])
  })

  it("leaves a rule out while one of its model's fields fails its own check", () => {
    const config = buildTestConfig()
    config.collections[0].serverValidation = z
      .looseObject({})
      .refine(() => false, { path: ["notes"], message: "Never passes" })

    expect(findPostErrors(config, { title: "ab", notes: "Simmer" })).toEqual([
      { path: "title", message: "Use at least 3 characters" },
    ])
  })

  it("runs a document's rule beside a block's error", () => {
    const config = buildConfigWithImageTextRule("serverValidation")
    config.collections[0].serverValidation = z
      .looseObject({})
      .refine(() => false, { path: ["notes"], message: "Never passes" })

    expect(
      findPostErrors(config, {
        notes: "Simmer",
        sections: [{ mostra_block_type: "image_text", body: 1 }],
      }).map(({ path }) => path)
    ).toEqual(["sections.0.body", "notes"])
  })

  it("puts an issue at no field on the document and on the block", () => {
    const config = buildTestConfig()
    const failing = z.looseObject({}).refine(() => false, "Not this way")
    config.collections[0].serverValidation = failing
    config.blocks![1].serverValidation = failing

    expect(
      findPostErrors(config, {
        notes: "Simmer",
        sections: [{ mostra_block_type: "image_text", body: STIR }],
      })
    ).toEqual([
      { path: "sections.0", message: "Not this way" },
      { path: "", message: "Not this way" },
    ])
  })

  it("leaves every rule out before the server fills the values, and a partial body's document rule", () => {
    const config = buildConfigWithImageTextRule("serverValidation")
    config.collections[0].serverValidation = z
      .looseObject({})
      .refine(() => false, { path: ["notes"], message: "Never passes" })
    const document = {
      notes: "Simmer",
      sections: [{ mostra_block_type: "image_text", image: "med_1" }],
    }

    expect(findPostErrors(config, document, { beforeFill: true })).toEqual([])
    expect(findPostErrors(config, document, { partial: true })).toEqual([
      { path: "sections.0.body", message: "Describe the image" },
    ])
  })

  it("hands a rule every field, an empty value as null and a date as its ISO text", () => {
    const config = buildTestConfig()
    config.collections[0].serverValidation = z.object({
      title: z.null(),
      keywords: z.null(),
      reading_time: z.null(),
      published_on: z.string().startsWith("2026"),
    })

    expect(
      findPostErrors(config, {
        title: "",
        keywords: [],
        notes: "Simmer",
        published_on: new Date("2026-11-16T10:00:00.000Z"),
      })
    ).toEqual([])
  })
})
