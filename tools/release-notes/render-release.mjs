import { Group } from "./parse-release.mjs"

/** The groups that list no change of their own in the release's text. */
const GROUPS_WITHOUT_CHANGES = [Group.SUMMARY, Group.MIGRATIONS, Group.DETAILS]

/**
 * Lists the groups of one name in an entry.
 *
 * @param entry - changeset as `parseRelease` reads it
 * @param name - group's name
 * @returns the groups, empty when the changeset has none
 */
function listGroups(entry, name) {
  return entry.groups.filter((group) => group.name === name)
}

/**
 * Whether an entry has a group of the name.
 *
 * @param entry - changeset as `parseRelease` reads it
 * @param name - group's name
 * @returns true when it has one
 */
function hasGroup(entry, name) {
  return listGroups(entry, name).length > 0
}

/**
 * Writes a change as one bullet that ends in the link of its PR.
 *
 * @param text - change, one line
 * @param pull - Markdown link of the PR, when the changelog has one
 * @returns the bullet
 */
function renderBullet(text, pull) {
  if (!pull) return `- ${text}`
  return `- ${text.replace(/[.:]$/, "")} (${pull})`
}

/**
 * Lists the changes a group holds: the first line of each top-level bullet, or the changeset's first
 * line when the group is empty.
 *
 * @param entry - changeset the group is in
 * @param group - group to read
 * @returns the changes, one line each
 */
function listGroupChanges(entry, group) {
  if (group.text === "") return [entry.lead]
  return group.text
    .split("\n")
    .filter((line) => line.startsWith("- "))
    .map((line) => line.slice(2))
}

/**
 * Writes the bullets of every group of one name.
 *
 * @param entries - changesets of the release
 * @param name - group's name
 * @returns the bullets
 */
function renderGroupBullets(entries, name) {
  return entries.flatMap((entry) =>
    listGroups(entry, name)
      .flatMap((group) => listGroupChanges(entry, group))
      .map((change) => renderBullet(change, entry.pull))
  )
}

/**
 * Whether the first line of an entry is the only change the release's text can take from it.
 *
 * @param entry - changeset as `parseRelease` reads it
 * @returns true when it has no group that lists a change
 */
function hasOnlyLead(entry) {
  return entry.groups.every(({ name }) => GROUPS_WITHOUT_CHANGES.includes(name))
}

/**
 * Writes one breaking change or highlight.
 *
 * @param entry - changeset the group is in
 * @param group - group to write
 * @param changelogLink - Markdown link of the version's changelog
 * @returns the text under its own heading
 */
function renderHighlight(entry, group, changelogLink) {
  const isBreaking = group.name === Group.BREAKING
  const parts = [`### ${group.title}`]
  if (isBreaking) parts.push("🚧 Breaking change")
  if (group.text) parts.push(group.text)
  if (isBreaking && hasGroup(entry, Group.BEHAVIOUR_CHANGES)) {
    parts.push(`The ${changelogLink} lists every change to make.`)
  }
  if (entry.pull) parts.push(entry.pull)
  return parts.join("\n\n")
}

/**
 * Writes the behaviour changes no breaking change introduces, so a release never leaves one out.
 *
 * @param entries - changesets of the release
 * @param changelogLink - Markdown link of the version's changelog
 * @returns a list with the text of one highlight, empty when every one is introduced
 */
function renderOtherBehaviourChanges(entries, changelogLink) {
  const bullets = entries
    .filter((entry) => hasGroup(entry, Group.BEHAVIOUR_CHANGES))
    .filter((entry) => !hasGroup(entry, Group.BREAKING))
    .map((entry) => renderBullet(entry.lead, entry.pull))
  if (bullets.length === 0) return []

  const introduction = `These changes can ask something of your project. The ${changelogLink} says what to do.`
  return [
    ["### Behaviour changes", introduction, bullets.join("\n")].join("\n\n"),
  ]
}

/**
 * Writes the highlights, the breaking ones first.
 *
 * @param entries - changesets of the release
 * @param changelogLink - Markdown link of the version's changelog
 * @returns the highlights, with a rule between them
 */
function renderHighlights(entries, changelogLink) {
  const renderAll = (name) =>
    entries.flatMap((entry) =>
      listGroups(entry, name).map((group) =>
        renderHighlight(entry, group, changelogLink)
      )
    )
  return [
    ...renderAll(Group.BREAKING),
    ...renderOtherBehaviourChanges(entries, changelogLink),
    ...renderAll(Group.HIGHLIGHT),
  ].join("\n\n---\n\n")
}

/**
 * Writes the texts of every group of one name, each text once.
 *
 * @param entries - changesets of the release
 * @param name - group's name
 * @returns the texts, a paragraph each
 */
function renderGroupTexts(entries, name) {
  const texts = entries.flatMap((entry) =>
    listGroups(entry, name).map(({ text }) => text)
  )
  return [...new Set(texts)].join("\n\n")
}

/**
 * Writes the text of a GitHub release from a version's changelog. A part with nothing to say is left
 * out.
 *
 * @param release - version as `parseRelease` reads it
 * @param source - `repositoryUrl`, the package's `packageName` and its `changelogPath` in the repository
 * @returns the text in Markdown
 */
export function renderRelease(
  release,
  { repositoryUrl, packageName, changelogPath }
) {
  const { version, previousVersion, entries } = release
  const anchor = version.replaceAll(".", "")
  const changelogUrl = `${repositoryUrl}/blob/develop/${changelogPath}#${anchor}`

  const leads = entries
    .filter(hasOnlyLead)
    .map((entry) => renderBullet(entry.lead, entry.pull))
  const otherChanges = [...renderGroupBullets(entries, Group.OTHER), ...leads]
  const parts = [
    ["Run migrations", renderGroupTexts(entries, Group.MIGRATIONS)],
    ["Highlights", renderHighlights(entries, `[changelog](${changelogUrl})`)],
    ["Features", renderGroupBullets(entries, Group.FEATURES).join("\n")],
    ["Fixes", renderGroupBullets(entries, Group.FIXES).join("\n")],
    ["Other changes", otherChanges.join("\n")],
  ]
  const sections = parts
    .filter(([, text]) => text !== "")
    .map(([heading, text]) => `## ${heading}\n\n${text}`)

  const tagPrefix = `${repositoryUrl}/compare/${packageName}@`
  const fullChangelog = previousVersion
    ? `[${previousVersion}...${version}](${tagPrefix}${previousVersion}...${packageName}@${version})`
    : `[${version}](${changelogUrl})`
  const summary = renderGroupTexts(entries, Group.SUMMARY)
  const blocks = [summary, ...sections, `**Full changelog**: ${fullChangelog}`]
  return `${blocks.filter((block) => block !== "").join("\n\n")}\n`
}
