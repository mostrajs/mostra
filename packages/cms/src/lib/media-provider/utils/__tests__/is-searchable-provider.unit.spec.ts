import { FileMediaProvider } from "../../file-media-provider"
import type { MediaList } from "../../admin-shared/types/media-list"
import { isSearchableProvider } from "../is-searchable-provider"

/** A provider over the File Module that can be searched. */
class SearchableProvider extends FileMediaProvider {
  static identifier = "searchable"

  /**
   * Answers an empty page.
   *
   * @returns No records.
   */
  async list(): Promise<MediaList> {
    return { media: [], count: 0 }
  }
}

/** A container the providers never call while the predicate runs. */
const container = { resolve: () => undefined } as never

describe("isSearchableProvider", () => {
  it("answers yes for a provider with list", () => {
    expect(isSearchableProvider(new SearchableProvider(container, {}))).toBe(
      true
    )
  })

  it("answers no for a provider without list", () => {
    expect(isSearchableProvider(new FileMediaProvider(container, {}))).toBe(
      false
    )
  })
})
