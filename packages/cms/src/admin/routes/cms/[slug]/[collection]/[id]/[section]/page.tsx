import { useParams } from "react-router-dom"
import { SINGLETON_ID } from "../../../../../../../admin-extensions/constants/singleton-id"
import { SingletonEditForm } from "../../../../../../cms/singleton-edit-form"
import { useSingletonSection } from "../../../../../../cms/common/hooks/use-singleton-section"
import { PageLoader } from "../../../../../../cms/common/page-loader"
import { EditMode } from "../../../../../../../lib/config/admin-shared"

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
  const { collection, sectionKeys, isMissing } = useSingletonSection({
    route: slug!,
    singleton: id === SINGLETON_ID ? name : undefined,
    section: key!,
    edit: EditMode.PAGE,
  })

  if (isMissing) {
    throw new Error(
      `Page "${slug}" has no section "${key}" of "${name}" edited on a page of its own`
    )
  }

  if (!collection) {
    return <PageLoader />
  }

  return (
    <SingletonEditForm
      collection={collection}
      sectionKeys={sectionKeys}
      inMainColumn
    />
  )
}

export default SingletonSectionPage
