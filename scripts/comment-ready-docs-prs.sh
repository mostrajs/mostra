#!/usr/bin/env bash
set -euo pipefail

# Comments "Ready to merge" on each open docs PR whose feature or fix is released (SDLC.md, "Docs").
# A PR from docs/feat-<name> or docs/fix-<name> pairs with the newest PR from feat/<name> or
# fix/<name>. Once that PR is merged, a release has shipped it, as every release publishes develop.
# A docs PR stays open until the maintainer merges it, so it gets the comment again at each release.
# Runs in release.yml after a publish.
# Requires: gh, authenticated through GH_TOKEN, with GH_REPO naming the repository.
# Usage: PUBLISHED_PACKAGES='[{"name":"@mostrajs/cms","version":"0.4.0"}]' bash scripts/comment-ready-docs-prs.sh

RELEASED="$(jq -r 'map("\(.name)@\(.version)") | join(", ")' <<< "${PUBLISHED_PACKAGES:-[]}")"

DOCS_PRS="$(gh pr list --base develop --state open --limit 100 --json number,headRefName \
  --jq '.[] | select(.headRefName | test("^docs/(feat|fix)-.")) | "\(.number) \(.headRefName)"')"

# The list comes on descriptor 3, so a gh call in the loop cannot read it from stdin.
while read -r -u 3 docs_number docs_branch; do
  [[ -z "$docs_number" ]] && continue
  pair_name="${docs_branch#docs/}"
  pair_branch="${pair_name/-//}"
  pair="$(gh pr list --head "$pair_branch" --state all --limit 100 --json number,state,createdAt \
    --jq 'sort_by(.createdAt) | last | select(. != null) | "\(.number) \(.state)"')"
  [[ -z "$pair" ]] && continue

  read -r pair_number pair_state <<< "$pair"
  [[ "$pair_state" != "MERGED" ]] && continue

  gh pr comment "$docs_number" \
    --body "#${pair_number} is released${RELEASED:+ in ${RELEASED}}. Ready to merge."
  echo "Commented on #${docs_number}, the docs of #${pair_number}."
done 3<<< "$DOCS_PRS"
