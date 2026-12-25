import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { parseRelease } from "./parse-release.mjs"
import { renderRelease } from "./render-release.mjs"

const SOURCE = {
  repositoryUrl: "https://github.com/acme/shop",
  packageName: "@acme/cms",
  changelogPath: "packages/cms/CHANGELOG.md",
}
const CHANGELOG_LINK =
  "[changelog](https://github.com/acme/shop/blob/develop/packages/cms/CHANGELOG.md#120)"

/**
 * Builds a changelog bullet the way @changesets/changelog-github writes it.
 *
 * @param number - number of the PR
 * @param text - text of the changeset
 * @returns the bullet, with every line but the first indented
 */
function buildEntry(number, text) {
  const pull = `[#${number}](https://github.com/acme/shop/pull/${number})`
  const commit = "[`abc1234`](https://github.com/acme/shop/commit/abc1234)"
  const indentedText = text.replaceAll("\n", "\n  ")
  return `- ${pull} ${commit} Thanks [@dev](https://github.com/dev)! - ${indentedText}`
}

/**
 * Builds the release text of version 1.2.0 with the given bullets.
 *
 * @param entries - bullets of the version's section
 * @returns the text of the GitHub release
 */
function buildNotes(...entries) {
  const changelog = [
    "# @acme/cms",
    "## 1.2.0",
    "### Minor Changes",
    ...entries,
    "## 1.1.0",
    "### Patch Changes",
    buildEntry(1, "An older change."),
  ].join("\n\n")
  return renderRelease(parseRelease(changelog, "1.2.0"), SOURCE)
}

describe("release notes", () => {
  it("writes every part in its order", () => {
    const feature = [
      "Pages can be translated.",
      "",
      "**Summary**",
      "",
      "Pages speak your language.",
      "",
      "**Run migrations**",
      "",
      "```bash",
      "npx medusa db:migrate",
      "```",
      "",
      "**Highlight: Translated pages**",
      "",
      "Name the base language:",
      "",
      "```ts",
      "**Not a label**",
      "```",
      "",
      "**Features**",
      "- The menu shows a logo.",
      "  - A nested detail.",
      "",
      "**Details**",
      "- Only in the changelog.",
    ].join("\n")
    const breaking = [
      "An invalid config stops the start.",
      "",
      "**Breaking: An invalid config stops Medusa**",
      "",
      "> Affects projects with an invalid config.",
      "",
      "**Behaviour changes - read before upgrading**",
      "- Fix the part the log names.",
    ].join("\n")
    const fix = "The button stays under the dialog.\n\n**Fixes**"

    const notes = buildNotes(
      buildEntry(2, feature),
      buildEntry(3, breaking),
      buildEntry(4, fix)
    )

    assert.equal(
      notes,
      `Pages speak your language.

## Run migrations

\`\`\`bash
npx medusa db:migrate
\`\`\`

## Highlights

### An invalid config stops Medusa

🚧 Breaking change

> Affects projects with an invalid config.

The ${CHANGELOG_LINK} lists every change to make.

[#3](https://github.com/acme/shop/pull/3)

---

### Translated pages

Name the base language:

\`\`\`ts
**Not a label**
\`\`\`

[#2](https://github.com/acme/shop/pull/2)

## Features

- The menu shows a logo ([#2](https://github.com/acme/shop/pull/2))

## Fixes

- The button stays under the dialog ([#4](https://github.com/acme/shop/pull/4))

**Full changelog**: [1.1.0...1.2.0](https://github.com/acme/shop/compare/@acme/cms@1.1.0...@acme/cms@1.2.0)
`
    )
  })

  it("names a behaviour change that no breaking change introduces", () => {
    const notes = buildNotes(
      buildEntry(
        2,
        "The list takes 100 rows.\n\n**Behaviour changes - read before upgrading**\n- Read by page."
      )
    )

    assert.match(notes, /### Behaviour changes/)
    assert.match(notes, /- The list takes 100 rows \(\[#2\]/)
  })

  it("lists a changeset without groups under the other changes", () => {
    const notes = buildNotes(buildEntry(2, "Reads are faster."))

    assert.match(notes, /^## Other changes\n\n- Reads are faster \(\[#2\]/)
  })

  it("leaves out a bumped dependency", () => {
    const notes = buildNotes(
      "- Updated dependencies [`abc1234`]:\n  - @acme/core@1.0.0"
    )

    assert.match(notes, /^\*\*Full changelog\*\*/)
  })

  it("links the changelog of a first release, which has no version before it", () => {
    const release = parseRelease("## 0.1.0\n\n- The first version.", "0.1.0")

    assert.match(
      renderRelease(release, SOURCE),
      /\*\*Full changelog\*\*: \[0\.1\.0\]\(\S+#010\)/
    )
  })

  it("refuses a group it does not know", () => {
    assert.throws(
      () => buildNotes(buildEntry(2, "A fix.\n\n**Fix**\n- A typo.")),
      /Unknown.*\*\*Fix\*\*/
    )
  })

  it("refuses a version the changelog does not have", () => {
    assert.throws(
      () => parseRelease("## 1.0.0", "2.0.0"),
      /no section "## 2\.0\.0"/
    )
  })
})
