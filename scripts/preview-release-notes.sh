#!/usr/bin/env bash
set -euo pipefail

# Shows on the release PR the text each GitHub release will get (SDLC.md, "Release"), in one comment
# that every run rewrites. Fails when a changeset has a group the text does not know.
# Runs in release.yml after the release PR is opened or updated.
# Requires: node, and gh, authenticated through GH_TOKEN, with GH_REPO naming the repository.
# Usage: RELEASE_PR=85 bash scripts/preview-release-notes.sh <checkout of the release PR>

if [[ $# -ne 1 || -z "${RELEASE_PR:-}" ]]; then
  echo "Error: set RELEASE_PR and name the folder of the release PR's checkout." >&2
  exit 1
fi

RELEASE_ROOT="$1"
COMMENT_FILE="$(mktemp)"
trap 'rm -f "$COMMENT_FILE"' EXIT

CHANGED_FILES="$(gh pr diff "$RELEASE_PR" --name-only)"
CHANGELOGS="$(grep -E '^packages/[^/]+/CHANGELOG\.md$' <<< "$CHANGED_FILES")"

echo "The text of the GitHub release, built from the changesets. To change it, edit the changeset on \`develop\`." > "$COMMENT_FILE"

while read -r changelog; do
  package_folder="$(dirname "$changelog")"
  tag="$(jq -r '"\(.name)@\(.version)"' "$RELEASE_ROOT/$package_folder/package.json")"
  notes="$(node tools/release-notes/build-release-notes.mjs "$package_folder" --root "$RELEASE_ROOT")"
  printf '\n# %s\n\n%s\n' "$tag" "$notes" >> "$COMMENT_FILE"
done <<< "$CHANGELOGS"

gh pr comment "$RELEASE_PR" --edit-last --create-if-none --body-file "$COMMENT_FILE"
