import { ActionMenu } from "@medusajs/dashboard/components"
import { PencilSquare } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import { SINGLETON_ID } from "../../../admin-extensions/constants/singleton-id"
import type { ClientCollection } from "../../../lib/collection/types/collection"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { buildPath } from "../common/utils/build-path"

type SingletonPageCardProps = {
  /** The slug of the route whose page shows the card. */
  route: string
  /** The singleton, edited on its page. */
  singleton: ClientCollection
}

/**
 * Shows a singleton edited on its page on a route's page: its singular label and description with
 * **Edit**, which opens the singleton's page.
 *
 * @param props - The route and the singleton.
 */
export const SingletonPageCard = ({
  route,
  singleton,
}: SingletonPageCardProps) => {
  const { t } = useAdminTranslation()

  return (
    <Container className="p-0">
      <div className="flex items-center justify-between gap-x-4 px-6 py-4">
        <div className="flex flex-col gap-y-1">
          <Heading level="h2">{singleton.labels.singular}</Heading>
          {singleton.admin.description && (
            <Text size="small" className="text-ui-fg-subtle">
              {singleton.admin.description}
            </Text>
          )}
        </div>
        <ActionMenu
          groups={[
            {
              actions: [
                {
                  icon: <PencilSquare />,
                  label: t("actions.edit"),
                  to: buildPath(route, singleton.slug, SINGLETON_ID),
                },
              ],
            },
          ]}
        />
      </div>
    </Container>
  )
}
