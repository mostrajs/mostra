import type { LinkPolicy } from "../../../shared/sanitize/types/link-policy"
import type { DefaultsValue } from "../admin-shared/types/config-value"
import type { Route } from "../admin-shared/types/route"
import type { CollectionConfig } from "../admin-shared/types/collection"
import type { BlockConfig } from "./block"
import type { MediaConfig } from "../admin-shared/types/media"
import type { RichTextEditor } from "../admin-shared/types/rich-text-editor"

export type Config = {
  /** The module whose service holds every model of the config, so one service writes a document. */
  module: string
  collections: CollectionConfig[]
  /**
   * The block types areas may hold; none when left out. The area model needs no key: it is the target
   * of the `mostra_areas` relation of what holds areas and of each block's `mostra_area`.
   */
  blocks?: BlockConfig[]
  /** Needed by any media field. */
  media?: MediaConfig
  /** How many levels of areas a document can nest; 4 when left out. */
  maxDepth?: number
  /**
   * The links every `url` field takes unless it sets its own: `protocols`, the schemes before `:`, and
   * `relative`, links starting with `/`, `#` or `?`. `http`, `https`, `mailto`, `tel` and relative links
   * when left out; `javascript`, `data` and `vbscript` are never allowed. The links of rich text
   * follow its editor's options.
   */
  linkPolicy?: Partial<LinkPolicy>
  /**
   * The rich text editor of every `richtext` field that sets none of its own. The CMS has no editor, so a
   * `richtext` field needs one here or on the field. A package gives it, and its plugin is in `plugins` too.
   *
   * @example
   * editor: lexicalEditor() // from @mostrajs/rich-text-lexical
   */
  editor?: RichTextEditor
  /**
   * The base language of the documents, which their own columns hold. Medusa records no default locale, so
   * the Admin names the base language after it, and leaves it out of the languages a document is
   * translated into. Required when a field of a collection or a block is on a `.translatable()` column.
   * Set it to the language the base values of your products are in.
   *
   * @example
   * localization: { defaultLocale: "en-US" }
   */
  localization?: {
    /** A BCP 47 code, such as `en-US`. */
    defaultLocale: string
  }
  versions?: {
    /** How many versions a document keeps, its latest and latest published always among them; 50. */
    maxPerDocument?: number
  }
  admin?: {
    /**
     * The i18next namespace a text's `t` names when it names none, filled by the project's
     * `src/admin/i18n/index.ts`. Not `translation`, Medusa's, nor `medusa-plugin-cms` or
     * `manager-form-fields`, the plugin's own.
     */
    translationNs?: string
    /**
     * The Admin's pages, as a tree: **Content** lists the top-level routes in order, and a route's
     * children sit under its page. Each route has its address, `/cms/<slug>`, and shows its
     * `collections`, each drawn as its kind does. A list of routes, or a function of the default, run once
     * when the CMS is first used. When left out, every collection is a top-level route of its own slug, in
     * config order. Every collection stands on exactly one route.
     *
     * @example
     * routes: [
     *   {
     *     slug: "pages",
     *     collections: ["page"],
     *     children: [
     *       {
     *         slug: "site",
     *         label: "Site",
     *         collections: ["page_settings", "page_settings_segment"],
     *       },
     *     ],
     *   },
     * ]
     */
    routes?: DefaultsValue<Route[], "defaultRoutes">
  }
}
