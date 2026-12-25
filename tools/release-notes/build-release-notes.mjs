#!/usr/bin/env node
/**
 * Prints the text of a package's GitHub release, built from its `CHANGELOG.md` (SDLC.md, "Release").
 *
 * Pure filesystem reads: no build, no network, no dependencies.
 *
 * Usage: node tools/release-notes/build-release-notes.mjs <package folder> [version] [--root <dir>]
 *   <package folder>  such as packages/cms
 *   [version]         the version in the package's package.json by default
 *   --root <dir>      repository root to read (default: the current working directory)
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { parseArgs } from "node:util"

import { parseRelease } from "./parse-release.mjs"
import { renderRelease } from "./render-release.mjs"

/**
 * Reads a JSON file.
 *
 * @param path - path of the file
 * @returns the parsed content
 */
function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"))
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { root: { type: "string", default: "." } },
})
const [packageFolder, requestedVersion] = positionals
if (!packageFolder) {
  console.error("Error: name the package's folder, such as packages/cms.")
  process.exit(1)
}

const packageJson = readJson(join(values.root, packageFolder, "package.json"))
const [, changelogOptions] = readJson(
  join(values.root, ".changeset/config.json")
).changelog
const changelogPath = `${packageFolder}/CHANGELOG.md`
const changelog = readFileSync(join(values.root, changelogPath), "utf8")

const release = parseRelease(changelog, requestedVersion ?? packageJson.version)
const releaseNotes = renderRelease(release, {
  repositoryUrl: `https://github.com/${changelogOptions.repo}`,
  packageName: packageJson.name,
  changelogPath,
})
process.stdout.write(releaseNotes)
