import { formatIdsKey } from "../format-ids-key"

describe("formatIdsKey", () => {
  it.each([
    ["tags", "tag_ids"],
    ["categories", "category_ids"],
    ["relatedTags", "related_tag_ids"],
    ["related_tags", "related_tag_ids"],
  ])("names the key of %s as %s", (relation, key) => {
    expect(formatIdsKey(relation)).toBe(key)
  })
})
