import { Spinner } from "@medusajs/icons"
import { useMemo } from "react"
import { useParams } from "react-router-dom"
import { SINGLETON_ID } from "../../../../../../../admin-extensions/constants/singleton-id"
import { SingletonEditForm } from "../../../../../../cms/singleton-edit-form"
import { useRoute } from "../../../../../../hooks/use-route"

/**
 * The page of one section of a singleton, at `/cms/<route>/<collection>/singleton/<section>`: the section
 * alone, in the main column, with its own **Save**. The header, the details on the side and a host's widgets
 * are those of the singleton's page.
 *
 * @throws The request's error, for the dashboard's error boundary. Also an error for an id other than
 * `SINGLETON_ID`, a singleton the route does not show, or a section without a page of its own.
 */
const SingletonSectionPage = () => {
  const { slug, collection: name, id, section: key } = useParams()
  const route = useRoute(slug!)
  const collection = route.data?.collections.find(
    (candidate) =>
      candidate.slug === name && candidate.singleton && id === SINGLETON_ID
  )
  const section = collection?.admin.sections.find(
    (candidate) =>
      candidate.key === key &&
      candidate.edit === "page" &&
      !candidate.sharesPage
  )
  // The same array across renders, as the form builds its schema and defaults from it.
  const sections = useMemo(() => [key!], [key])

  if (route.isError) {
    throw route.error
  }

  if (route.isSuccess && !section) {
    throw new Error(
      `Page "${slug}" has no section "${key}" of "${name}" edited on a page of its own`
    )
  }

  if (!collection) {
    return (
      <div className="flex justify-center py-16">
        <Spinner className="text-ui-fg-interactive animate-spin" />
      </div>
    )
  }

  return (
    <SingletonEditForm
      collection={collection}
      sections={sections}
      inMainColumn
    />
  )
}

export default SingletonSectionPage
