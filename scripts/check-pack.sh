#!/usr/bin/env bash
set -euo pipefail

# Checks that a package's tarball holds the files it must ship, before the release publishes it.
# Yarn packs by the "files" of package.json; a pattern it reads differently from npm once left the
# whole build out of a published version.
# Runs in the package's folder, as `yarn run` starts it there, after the package's build.
# Usage: bash ../../scripts/check-pack.sh <path in the tarball>...

if [[ $# -eq 0 ]]; then
  echo "Error: name at least one file the package must ship." >&2
  exit 1
fi

PACK_CONTENTS="$(yarn pack --dry-run)"

MISSING=0
for REQUIRED_PATH in "$@"; do
  if ! grep -qF "$REQUIRED_PATH" <<<"$PACK_CONTENTS"; then
    echo "Error: the package would ship without ${REQUIRED_PATH}." >&2
    MISSING=1
  fi
done

if [[ "$MISSING" -ne 0 ]]; then
  echo "$PACK_CONTENTS"
  exit 1
fi

echo "The package holds $# required file(s)."
