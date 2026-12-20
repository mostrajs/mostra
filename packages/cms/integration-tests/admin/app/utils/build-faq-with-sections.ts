import type { CollectionConfig } from "../../../../src/lib/config/admin-shared/types/collection"

/**
 * Puts the questions of the FAQ in a section of their own, so a save of one sends no title. It also asks for
 * at least one question.
 *
 * @param faq - The FAQ's config.
 * @returns The config with two sections.
 */
export const buildFaqWithSections = (
  faq: CollectionConfig
): CollectionConfig => ({
  ...faq,
  admin: {
    ...faq.admin,
    sections: [
      { key: "faq", label: "FAQ", fields: ["title"] },
      {
        key: "questions",
        label: "Questions",
        fields: [],
        areas: ["questions"],
      },
    ],
  },
  areas: { questions: { ...faq.areas!.questions, minRows: 1 } },
})
