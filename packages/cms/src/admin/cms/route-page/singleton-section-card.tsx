import { ActionMenu, SectionRow } from "@medusajs/dashboard/components"
import { PencilSquare } from "@medusajs/icons"
import { Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { DocumentFieldValue } from "../common/document-field-value"
import { EMPTY_FIELD_VALUE } from "../common/field/utils/format-field-value"
import type { SectionCard } from "./types/section-card"

type SingletonSectionCardProps = {
  card: SectionCard
  /** The values shown: the document's, or the defaults of its fields before the first save. */
  shownValues: Record<string, unknown>
  /** Whether the section has all it needs. The card says so when it has not. */
  isComplete: boolean
  /** The Admin path **Edit** opens: the section's drawer or page, or the singleton's page. */
  editPath: string
}

/**
 * Shows one section of a singleton read-only. At the top are its label and description with **Edit** and,
 * while something it needs is missing, a badge. Below is a row per field with its value by its kind, and a
 * row per area with its number of blocks.
 *
 * @param props - The card, the values it shows, whether the section is complete, and where it is edited.
 */
export const SingletonSectionCard = ({
  card,
  shownValues,
  isComplete,
  editPath,
}: SingletonSectionCardProps) => {
  const { t } = useAdminTranslation()

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div className="flex flex-col gap-y-1">
          <Heading level="h2">{card.label}</Heading>
          {card.description && (
            <Text size="small" className="text-ui-fg-subtle">
              {card.description}
            </Text>
          )}
        </div>
        <div className="flex items-center gap-x-4">
          {!isComplete && (
            <StatusBadge color="orange">{t("sections.incomplete")}</StatusBadge>
          )}
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <PencilSquare />,
                    label: t("actions.edit"),
                    to: editPath,
                  },
                ],
              },
            ]}
          />
        </div>
      </div>
      {card.fields.map((field) => (
        <SectionRow
          key={field.name}
          title={field.label}
          value={
            <DocumentFieldValue field={field} value={shownValues[field.name]} />
          }
        />
      ))}
      {card.areas.map(({ name, label }) => {
        const count = ((shownValues[name] ?? []) as unknown[]).length

        return (
          <SectionRow
            key={name}
            title={label}
            value={
              count ? t("sections.blockCount", { count }) : EMPTY_FIELD_VALUE
            }
          />
        )
      })}
    </Container>
  )
}
