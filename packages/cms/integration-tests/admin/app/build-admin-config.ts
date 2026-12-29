import type { CollectionConfig } from "../../../src/lib/config/admin-shared/types/collection"
import type { RichTextEditor } from "../../../src/lib/config/admin-shared/types/rich-text-editor"
import type { Config } from "../../../src/lib/config/types/config"
import { buildTestConfig } from "../../modules/test-content/cms-config"
import { buildPostWithTabs } from "./utils/build-post-with-tabs"
import { buildFooterWithSections } from "./utils/build-footer-with-sections"
import { buildProductPageWithComponent } from "./utils/build-product-page-with-component"
import { buildSiteSettingsWithEdits } from "./utils/build-site-settings-with-edits"
import { buildPostTagWithGroup } from "./utils/build-post-tag-with-group"
import { MAX_FILE_SIZE, PROVIDER_MIME_TYPES } from "./constants/media"
import { TestMediaProvider } from "./media-provider/test-media-provider"

/** What changes in the config of a collection, by its slug. */
const CHANGES: Record<
  string,
  (collection: CollectionConfig) => CollectionConfig
> = {
  post: buildPostWithTabs,
  footer: buildFooterWithSections,
  site_settings: buildSiteSettingsWithEdits,
  post_tag: buildPostTagWithGroup,
  product_page: buildProductPageWithComponent,
}

/**
 * Builds the config the browser tests of the Admin run on. It is the one of the unit and the HTTP tests, with
 * the forms those tests do not need and a media provider that can be searched.
 *
 * @param editor - The editor of the `richtext` fields.
 * @returns The config.
 */
export const buildAdminConfig = (editor: RichTextEditor): Config => {
  const config = buildTestConfig(editor)

  return {
    ...config,
    collections: config.collections.map(
      (collection) => CHANGES[collection.slug]?.(collection) ?? collection
    ),
    media: {
      provider: {
        resolve: TestMediaProvider,
        options: {
          maxFileSize: MAX_FILE_SIZE,
          mimeTypes: PROVIDER_MIME_TYPES,
        },
      },
    },
  }
}
