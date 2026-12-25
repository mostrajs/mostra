#!/usr/bin/env bash
set -euo pipefail

# Replaces the text of each published package's GitHub release, which Changesets fills with the
# changelog section, with the one built from the changesets (SDLC.md, "Release").
# Runs in release.yml after a publish.
# Requires: node, and gh, authenticated through GH_TOKEN, with GH_REPO naming the repository.
# Usage: PUBLISHED_PACKAGES='[{"name":"@mostrajs/cms","version":"0.4.0"}]' bash scripts/write-release-notes.sh

NOTES_FILE="$(mktemp)"
trap 'rm -f "$NOTES_FILE"' EXIT

PACKAGES="$(jq -r '.[] | "\(.name) \(.version)"' <<< "${PUBLISHED_PACKAGES:-[]}")"

# The list comes on descriptor 3, so a gh call in the loop cannot read it from stdin.
while read -r -u 3 name version; do
  [[ -z "$name" ]] && continue
  package_json="$(jq -r --arg name "$name" 'select(.name == $name) | input_filename' packages/*/package.json)"
  package_folder="$(dirname "$package_json")"

  node tools/release-notes/build-release-notes.mjs "$package_folder" "$version" > "$NOTES_FILE"
  gh release edit "${name}@${version}" --notes-file "$NOTES_FILE"
  echo "Wrote the text of ${name}@${version}."
done 3<<< "$PACKAGES"
