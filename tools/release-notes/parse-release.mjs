/**
 * The groups a changeset may have, each a bold label on a line of its own. `BREAKING` and `HIGHLIGHT`
 * carry a title after a colon.
 */
export const Group = Object.freeze({
  SUMMARY: "Summary",
  MIGRATIONS: "Run migrations",
  BREAKING: "Breaking",
  HIGHLIGHT: "Highlight",
  BEHAVIOUR_CHANGES: "Behaviour changes - read before upgrading",
  FEATURES: "Features",
  FIXES: "Fixes",
  OTHER: "Other changes",
  DETAILS: "Details",
})

const TITLED_GROUPS = [Group.BREAKING, Group.HIGHLIGHT]
const VERSION_HEADING = /^## (\d+\.\d+\.\d+\S*)$/
const LABEL = /^\*\*([^*]+)\*\*$/
const FENCE = /^\s*(```|~~~)/

/** What @changesets/changelog-github writes before a changeset's first line: PR, commit, author. */
const ENTRY_LINE =
  /^- (?:(\[#\d+\]\(\S+?\)) )?(?:\[`[0-9a-f]+`\]\(\S+?\) )?(?:Thanks .+?! )?(?:- )?(.+)$/

/**
 * Marks which lines are inside a fenced code block, the fences included.
 *
 * @param lines - lines of a Markdown text
 * @returns one boolean per line
 */
function markCodeLines(lines) {
  let isInside = false
  return lines.map((line) => {
    if (!FENCE.test(line)) return isInside
    isInside = !isInside
    return true
  })
}

/**
 * Reads a label line into its group and its title.
 *
 * @param label - text between the asterisks
 * @returns the group's name, and the title of a breaking change or a highlight
 * @throws when the label names no group, as its text would be lost
 */
function parseLabel(label) {
  const titledGroup = TITLED_GROUPS.find((group) =>
    label.startsWith(`${group}: `)
  )
  if (titledGroup) {
    return { name: titledGroup, title: label.slice(titledGroup.length + 2) }
  }

  const isUntitledGroup =
    Object.values(Group).includes(label) && !TITLED_GROUPS.includes(label)
  if (!isUntitledGroup) {
    throw new Error(
      `Unknown changeset group "**${label}**". See SDLC.md, "Release".`
    )
  }
  return { name: label }
}

/**
 * Splits the text after a changeset's first line into its groups.
 *
 * @param lines - lines of the text, without the indent of the changelog's bullet
 * @returns the groups in their order, each with its text
 */
function parseGroups(lines) {
  const codeLines = markCodeLines(lines)
  const groups = []

  lines.forEach((line, index) => {
    const label = codeLines[index] ? null : line.match(LABEL)
    if (label) {
      groups.push({ ...parseLabel(label[1]), lines: [] })
      return
    }
    groups.at(-1)?.lines.push(line)
  })

  return groups.map(({ lines: groupLines, ...group }) => ({
    ...group,
    text: groupLines.join("\n").trim(),
  }))
}

/**
 * Reads one bullet of a version's section, which is one changeset.
 *
 * @param lines - lines of the bullet
 * @returns the link of its PR, its first line and its groups
 */
function parseEntry([firstLine, ...otherLines]) {
  const [, pull, lead] = firstLine.match(ENTRY_LINE)
  const groups = parseGroups(
    otherLines.map((line) => line.replace(/^ {2}/, ""))
  )
  return { pull, lead, groups }
}

/**
 * Splits a version's section into its bullets. A changeset's own lists are indented under its bullet.
 *
 * @param lines - lines of the section
 * @returns the lines of each bullet
 */
function splitEntries(lines) {
  const entries = []
  for (const line of lines) {
    if (line.startsWith("- ")) entries.push([line])
    else if (!line.startsWith("### ")) entries.at(-1)?.push(line)
  }
  return entries
}

/**
 * Reads a version's section of a package's changelog.
 *
 * @param changelog - full text of `CHANGELOG.md`
 * @param version - version to read, such as `0.5.0`
 * @returns the version, the one released before it, and one entry per changeset
 * @throws when the changelog has no section of the version
 */
export function parseRelease(changelog, version) {
  const lines = changelog.split("\n")
  const headings = lines.flatMap((line, index) => {
    const heading = line.match(VERSION_HEADING)
    return heading ? [{ version: heading[1], index }] : []
  })

  const position = headings.findIndex((heading) => heading.version === version)
  if (position === -1)
    throw new Error(`The changelog has no section "## ${version}".`)

  const start = headings[position].index + 1
  const previous = headings[position + 1]
  const nextHeading = lines.findIndex(
    (line, index) => index >= start && line.startsWith("## ")
  )
  const end = nextHeading === -1 ? lines.length : nextHeading

  const entries = splitEntries(lines.slice(start, end))
    .filter(([firstLine]) => !firstLine.startsWith("- Updated dependencies"))
    .map(parseEntry)
  return { version, previousVersion: previous?.version, entries }
}
