import { z } from "@medusajs/framework/zod"
import { describeInputJsonSchema } from "../describe-input-json-schema"
import { hasNullInput } from "../has-null-input"

describe("hasNullInput", () => {
  it.each([
    ["a nullable text", z.string().nullable(), true],
    ["a nullable text with a limit", z.string().max(70).nullish(), true],
    ["a nullable choice", z.enum(["a", "b"]).nullable(), true],
    ["a nullable text inside a union", z.union([z.number(), z.null()]), true],
    ["any value", z.unknown(), true],
    [
      "a nullable text that is transformed",
      z
        .string()
        .nullable()
        .transform((text) => text ?? ""),
      true,
    ],
    ["a text", z.string(), false],
    ["an optional text", z.string().optional(), false],
    ["a choice", z.enum(["a", "b"]), false],
    ["one value", z.literal("a"), false],
    ["a list", z.array(z.string()), false],
  ])("answers for %s", (_name, schema, expected) => {
    expect(hasNullInput(describeInputJsonSchema(schema)!)).toBe(expected)
  })
})
