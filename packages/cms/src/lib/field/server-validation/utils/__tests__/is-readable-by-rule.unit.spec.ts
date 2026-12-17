import { z } from "@medusajs/framework/zod"
import { isReadableByRule } from "../is-readable-by-rule"

describe("isReadableByRule", () => {
  it.each([
    ["a nullable text", z.string().nullable(), true],
    ["a nullable text with a limit", z.string().max(70).nullish(), true],
    ["a nullable choice", z.enum(["a", "b"]).nullable(), true],
    ["a union with null", z.union([z.number(), z.null()]), true],
    ["any value", z.unknown(), true],
    ["a coerced text", z.coerce.string(), true],
    ["a text with a fallback", z.string().catch(""), true],
    [
      "a text filled in before its check",
      z.preprocess((value) => value ?? "", z.string().min(1)),
      true,
    ],
    [
      "a nullable text refused by its own refinement",
      z
        .string()
        .nullable()
        .refine((text) => text !== null),
      true,
    ],
    ["a text", z.string(), false],
    ["an optional text", z.string().optional(), false],
    ["a named text", z.string().meta({ id: "RuleNote" }), false],
    ["a choice", z.enum(["a", "b"]), false],
    ["a list", z.array(z.string()), false],
    [
      "a nullable text handed on to a text",
      z.string().nullable().pipe(z.string()),
      false,
    ],
  ])("answers for null in %s", (_name, schema, expected) => {
    expect(isReadableByRule(z, z.object({ note: schema }), "note", null)).toBe(
      expected
    )
  })

  it("answers by the type of a filled value, not by its limits", () => {
    const rule = z.object({
      source: z.enum(["shop", "web"]).nullable(),
      note: z.string().max(3).nullable(),
    })

    expect(isReadableByRule(z, rule, "source", "web")).toBe(true)
    expect(isReadableByRule(z, rule, "source", "phone")).toBe(false)
    expect(isReadableByRule(z, rule, "note", "too long")).toBe(true)
  })

  it("takes a field the rule does not name, whatever the others refuse", () => {
    expect(
      isReadableByRule(z, z.object({ title: z.string() }), "note", null)
    ).toBe(true)
  })

  it("leaves a schema that throws to the save", () => {
    const rule = z.object({
      note: z
        .string()
        .nullable()
        .transform((text) => text!.trim()),
    })

    expect(isReadableByRule(z, rule, "note", null)).toBe(true)
  })
})
