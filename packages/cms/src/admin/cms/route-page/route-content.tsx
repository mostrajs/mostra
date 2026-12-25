import { LayoutComposer } from "@medusajs/dashboard/components"
import { useMemo } from "react"
import type { ClientCollection } from "../../../lib/collection/admin-shared"
import type { RegistryRoute } from "../../../lib/registry/admin-shared"
import { useAdminTranslation } from "../../hooks/use-admin-translation"
import { buildFieldDefaults } from "../common/field/utils/build-field-defaults"
import { PageColumnsContext } from "../page-layout/page-columns-context"
import { isSectionComplete } from "./utils/is-section-complete"
import { listSectionCards } from "./utils/list-section-cards"
import { RouteListTable } from "../route-list-table"
import { useSingletonDocuments } from "../common/hooks/use-singleton-documents"
import { SingletonSectionCard } from "./singleton-section-card"
import { ListEntry } from "./list-entry"
import { buildSectionEditPath } from "./utils/build-section-edit-path"
import type { RouteWidgetData } from "../../../admin-extensions/types/widget-data"
import { PageLoader } from "../common/page-loader"
import { ColumnPosition } from "../../../shared/layout/constants/column-position"

type RouteContentProps = {
  route: RegistryRoute<string>
  /** The collections the route shows, in its order. */
  collections: ClientCollection[]
}

/**
 * A route's page in the CMS's two columns, with its collections in order. A list is its table, in its entry's
 * column. A singleton is a card per section, each in its section's column. The cards have the values of its
 * document, or the defaults of its fields before the first save. On a route that is not one list alone, the
 * routes under it come after them. A host's widgets in `cms.route.details` and `.side` are arranged by
 * Customize Layout alone. A route of one list keeps the routes under it as its table's buttons.
 *
 * @param props - The route and its collections.
 * @throws The singletons' requests' error while their documents are not read, for the dashboard's error
 * boundary. A later read that fails keeps the documents shown.
 */
export const RouteContent = ({ route, collections }: RouteContentProps) => {
  const { t } = useAdminTranslation()
  const singletons = useMemo(
    () => collections.filter(({ singleton }) => singleton),
    [collections]
  )
  const { documents, isError, error } = useSingletonDocuments(
    singletons.map(({ slug }) => slug)
  )
  const cards = useMemo(
    () =>
      Object.fromEntries(
        singletons.map((singleton) => [
          singleton.slug,
          listSectionCards(singleton),
        ])
      ),
    [singletons]
  )
  const alone = collections.length === 1 && !collections[0].singleton

  if (isError && !documents) {
    throw error
  }

  if (!documents) {
    return <PageLoader />
  }

  /**
   * Renders what one column draws: each list placed there, and each singleton's sections placed
   * there, in the route's order.
   *
   * @param position - The column.
   * @returns The column's content.
   */
  const renderColumn = (position: ColumnPosition) =>
    route.collections.flatMap((entry) => {
      const collection = collections.find(
        ({ slug }) => slug === entry.collection
      )

      if (!collection) {
        return []
      }

      if (!collection.singleton) {
        return entry.position === position
          ? [
              <ListEntry
                key={entry.key}
                route={route}
                entry={entry}
                collection={collection}
                alone={alone}
              />,
            ]
          : []
      }

      const shownValues =
        documents[collection.slug] ?? buildFieldDefaults(collection.fields)

      return cards[collection.slug][position].map((card) => (
        <SingletonSectionCard
          key={`${entry.key}:${card.key}`}
          card={card}
          shownValues={shownValues}
          isComplete={isSectionComplete(
            card,
            collection.validationScopes,
            shownValues
          )}
          editPath={buildSectionEditPath(route.slug, collection.slug, card)}
        />
      ))
    })

  const side = renderColumn(ColumnPosition.SIDE)

  return (
    <PageColumnsContext.Provider
      value={{
        main: [
          ...renderColumn(ColumnPosition.MAIN),
          ...(!alone && route.children.length
            ? [
                <RouteListTable
                  key="children"
                  parent={route.slug}
                  heading={t("routes.children")}
                  headingLevel="h2"
                />,
              ]
            : []),
        ],
        // Without content of its own the page has no side column, so its tables take the full width.
        ...(side.length > 0 && { side }),
      }}
    >
      <LayoutComposer
        widgetsZonePrefix="cms.route.details"
        preferredLayoutId="cms:two-column"
        hasOutlet={false}
        data={
          {
            route: { slug: route.slug, label: route.label },
            collections: collections.map(({ slug, labels, singleton }) => ({
              slug,
              labels,
              singleton,
              ...(singleton && { document: documents[slug] }),
            })),
          } satisfies RouteWidgetData
        }
        sections={{ main: null, side: null }}
      />
    </PageColumnsContext.Provider>
  )
}
