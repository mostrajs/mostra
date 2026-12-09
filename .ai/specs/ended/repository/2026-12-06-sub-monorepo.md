# Monorepo for the Mostra Packages

**Date:** 2026-12-06
**Status:** done
**Area:** tooling
**Related:** [cms main spec](../../cms/2026-11-04-main-spec.md) (D31, the form toolkit),
[SDLC.md](../../../../SDLC.md) ("Release")

> Folder: `.ai/specs/ended/repository/`
> Filename: `2026-12-06-sub-monorepo.md`

## TLDR

The repository `mostrajs/cms` becomes `mostrajs/mostra`, a Yarn 4 workspace that holds every
`@mostrajs/*` package. `@mostrajs/cms` moves to `packages/cms/`, and `@mostrajs/media` and the form
toolkit follow later. The layout follows `medusajs/medusa`: packages under `packages/`, shared tooling
and rules at the root, and one Changesets setup. Each package keeps its own version, changelog, tag and
GitHub release, as Medusa releases `@medusajs/ui`. A new option in media releases media alone.

The repository, the CI, the skills, the agent rules and the Medusa upgrades exist once. This spec ends
when `@mostrajs/cms` is released from `packages/cms/` and the docs site syncs from that release.

## Problem

Every package in its own repository repeats the tooling, the CI, the release workflow, the skills and
the agent rules, and each Medusa upgrade runs once per repository. The copies drift. The media package
also implements the CMS's media provider contract (`AbstractCmsMediaProvider`) and needs the form
toolkit's media components. In separate repositories, a change to either would need a CMS release
before media could follow it, and no CI would check the two together.

## Current State and Evidence

- `package.json` - one package, `@mostrajs/cms` 0.2.2, `repository` `mostrajs/cms`, Yarn 4.18.1 through
  `packageManager`. Its scripts mix the package's own (`build`, `lint`, `test:unit`) with the
  repository's (`changeset`, `pr:create`, `lessons:check`, `test:db:up`).
- `.yarnrc.yml` - `nodeLinker: node-modules`, which a workspace keeps.
- `.changeset/config.json` - `@changesets/changelog-github` with `repo: mostrajs/cms`, no `fixed` or
  `linked` group.
- `node_modules/@changesets/cli/dist/gitTags.mjs` - Changesets tags `v<version>` only when the
  repository is a single root package, and `<name>@<version>` in any workspace. Once the CMS sits in
  `packages/cms/`, its next tag is `@mostrajs/cms@<version>`, even with no second package.
- `.github/workflows/release.yml` - builds with `yarn build` at the root, checks the packed tarball for
  `.medusa/server/src/lib/index.js` and `.medusa/server/src/admin/index.js`, publishes through
  `changesets/action/publish@v2`, and rebuilds the docs site after every publication. npm's trusted
  publisher names this file.
- [changesets/action `publish/action.yml`](https://github.com/changesets/action/blob/main/publish/action.yml) -
  the publish step outputs `published` and `published-packages`, a JSON array of `{ name, version }`.
  It creates the tags and one GitHub release per package by default.
- `.github/workflows/ci.yml` - the gate at the root: `yarn lint`, `yarn typecheck`,
  `yarn typecheck:admin`, `yarn format:check`, `yarn test:unit`, on Node.js 22 and 24.
- `.github/labeler.yml` - labels a PR by its branch prefix only.
- `SDLC.md`, "Release" - the trusted publisher is `mostrajs`, `cms`, `release.yml`. A first version is
  published by hand, because npm sets a trusted publisher only on a package that exists. The old
  package's tags carry the prefix `medusa-plugin-cms-` (2 tags), and `v0.1.0` to `v0.2.2` belong to
  `@mostrajs/cms`.
- `medusa-config.ts`, `jest.config.js`, `tsconfig.json`, `tsconfig.typecheck.json`, `eslint.config.ts`,
  `integration-tests/` - every path in them is relative to the package's root, so they move unchanged.
- `.prettierignore` - `src/modules/*/migrations/`, read from the directory `prettier` runs in.
- `.gitignore` - names no path of the package's own, so it stays at the root unchanged.
- `docker-compose.test.yml` - one Postgres 16 on port 5432, which every package's integration tests
  would share. `integration-tests/setup.js` reads `.env` from the directory the tests run in.
- `tools/check-lessons.mjs`, `.ai/agentic.config.json` - lessons at `.ai/lessons`, modules read from the
  folders of `.ai/specs`.
- `AGENTS.md` - repository rules and CMS rules in one file. Its Skill Router and its "Project Structure"
  name paths from the package's root (`src/api/**`).
- `mostra-docs/scripts/sync-docs.ts` - clones `https://github.com/mostrajs/cms`, takes the highest tag
  matching `^v(\d+)\.(\d+)\.(\d+)$`, and reads `docs/` from the clone's root. `CMS_DOCS_DIR` points at a
  local checkout's root.
- [medusajs/medusa `.changeset/config.json`](https://github.com/medusajs/medusa/blob/develop/.changeset/config.json) -
  `fixed: [["@medusajs/*", "create-medusa-app", "!@medusajs/ui"]]`, and
  `onlyUpdatePeerDependentsWhenOutOfRange: true` under
  `___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH`. The packages sit in `packages/medusa`,
  `packages/core/*`, `packages/modules/*`, `packages/admin/*` and `packages/design-system/ui`.
- **Inference:** without `onlyUpdatePeerDependentsWhenOutOfRange`, Changesets gives a package a major
  bump whenever a package it lists as a peer is released. Medusa sets the option for this reason.

## Decisions

These come from the conversation of 2026-12-05 and 2026-12-06 (user):

- One repository for every `@mostrajs/*` package, renamed from `mostrajs/cms` to `mostrajs/mostra`.
  The `@codee-sh/*` plugins stay in their own repositories: they are another brand, on Medusa 2.8.8.
- Each package has its own version. There is no `fixed` group, so a release of one package leaves the
  others alone.
- `onlyUpdatePeerDependentsWhenOutOfRange: true`, as Medusa sets it.
- Tags and GitHub releases per package, `@mostrajs/<package>@<version>`, created by the release
  workflow only. The old `v*` tags stay as the CMS's history.
- MIT for every package in this repository. A closed package would live in a private repository of its
  own.
- `@mostrajs/media` works without the CMS. Its CMS adapter is a subpath entry with `@mostrajs/cms` as an
  optional peer, and a lint rule keeps the rest of media free of CMS imports.
- The form toolkit (D31) becomes a package of its own in this repository, with its own version, as
  `@medusajs/ui` is in Medusa's. Media cannot import it from `@mostrajs/cms`, and it needs the toolkit's
  media components.
- No release of its own (user, 2026-12-06). The package's code and contents do not change, and a patch
  that only changes links would show users a version with nothing in it. npm keeps 0.2.2 with the old
  links, which GitHub redirects. The next CMS release that a feature or a fix brings is the first from
  the workspace, and carries the new links and the new tag.
- Scope: this spec moves the CMS and ends with its first release from `packages/cms/`. Media, the
  toolkit's extraction, its name, its build and how a host gets one copy of it are the media spec's,
  in `.ai/specs/media/`. This spec only makes the workspace take a package that is not a Medusa plugin.

## Target Behavior

- `packages/cms/` builds, tests and publishes `@mostrajs/cms` as the root does today.
- The gate runs once at the root, with the same commands, for every package.
- Merging the release PR publishes each package that has changesets, tags it
  `@mostrajs/<package>@<version>`, and creates one GitHub release per package.
- The docs site syncs the CMS's docs from the highest `@mostrajs/cms@*` tag, and rebuilds only when the
  CMS is published.
- A second package, a Medusa plugin or not, joins under `packages/` with no change to the root's
  scripts or workflows.

## Proposed Solution

### Layout

```
mostrajs/mostra
├── package.json            private, workspaces, packageManager, the repository's scripts
├── yarn.lock  .yarnrc.yml  .yarn/
├── .changeset/  .github/  scripts/  tools/
├── .ai/                    specs per module folder (cms/, repository/, later media/), one lessons catalog
├── AGENTS.md  SDLC.md  CODE_REVIEW.md  CONTRIBUTING.md  README.md  LICENSE
├── .gitignore  .prettierrc  docker-compose.test.yml  skills-lock.json
└── packages/
    └── cms/                @mostrajs/cms
        ├── package.json  README.md  CHANGELOG.md  LICENSE  AGENTS.md  index.d.ts
        ├── src/  docs/  integration-tests/
        └── medusa-config.ts  jest.config.js  tsconfig*.json  eslint.config.ts  .prettierignore
```

`packages/` stays flat. Medusa's groups (`packages/modules/`, `packages/admin/`) pay off at many
packages of one kind, not at three.

### What moves and what stays

| Moves to `packages/cms/`, unchanged | Stays at the root |
|---|---|
| `src/`, `docs/`, `integration-tests/`, `index.d.ts` | `.ai/`, `.changeset/`, `.github/`, `scripts/`, `tools/` |
| `package.json`, `README.md`, `CHANGELOG.md`, `LICENSE` | `.yarn/`, `.yarnrc.yml`, `yarn.lock`, `skills-lock.json` |
| `medusa-config.ts`, `jest.config.js`, `tsconfig.json`, `tsconfig.typecheck.json` | `AGENTS.md`, `SDLC.md`, `CODE_REVIEW.md`, `CONTRIBUTING.md` |
| `eslint.config.ts`, `.prettierignore` | `.gitignore`, `.prettierrc`, `docker-compose.test.yml` |

The root gets a new `package.json`, `README.md` and `LICENSE`. The npm page of a package is its own
`README.md`, and `yarn pack` takes the `LICENSE` from the package's folder only.

`.env` and `.medusa/` are not tracked. The user moves `.env` to `packages/cms/`, and the next build
writes `.medusa/` there.

### Root `package.json`

- `"name": "mostra"`, `"private": true`, `"workspaces": ["packages/*"]`, and `packageManager` moved
  from the package.
- The gate's scripts, each one `yarn workspaces foreach --all --no-private --topological-dev run <script>`:
  `lint`, `typecheck`, `typecheck:admin`, `format:check`, `test:unit`, `build`, `pack:check`.
  `--no-private` leaves out the root, which would otherwise run its own script again.
  `--topological-dev` builds a package before the packages that depend on it, which the toolkit will
  need. A package without the script is skipped.
- The repository's scripts, moved from the package: `changeset`, `pr:create`, `lessons:check`,
  `test:db:up`, `test:db:down`.
- `devDependencies`: `@changesets/cli` and `@changesets/changelog-github`, moved from the package.

CI keeps its commands, since the root's script names stay those of today.

### `packages/cms/package.json`

- Loses `packageManager`, the repository's scripts and the Changesets devDependencies.
- Gains `"pack:check": "bash ../../scripts/check-pack.sh .medusa/server/src/lib/index.js .medusa/server/src/admin/index.js"`.
- `repository` becomes `{ "type": "git", "url": "https://github.com/mostrajs/mostra.git", "directory": "packages/cms" }`,
  `homepage` `https://github.com/mostrajs/mostra/tree/develop/packages/cms#readme`, and `bugs`
  `https://github.com/mostrajs/mostra/issues`.
- `test:db:generate` stays: it runs in the package against the root's Postgres.

### Pack check

`scripts/check-pack.sh` takes the files a package must ship, runs `yarn pack --dry-run` in the
package's folder, and fails, printing the tarball's list, when one is missing. It replaces the inline
check of `release.yml`. Each package names its own files, so the toolkit, which is no Medusa plugin,
checks its own build output with the same script.

### Changesets

`.changeset/config.json` gets `"repo": "mostrajs/mostra"` for the changelog and
`"___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH": { "onlyUpdatePeerDependentsWhenOutOfRange": true }`.
No `fixed` and no `linked` group. The root is private, so Changesets neither versions nor tags it.

### Workflows

- `ci.yml` - unchanged.
- `release.yml` - the build step stays `yarn build`. The check step becomes `yarn pack:check`. The docs
  rebuild runs only when `@mostrajs/cms` was published:
  `steps.publish.outputs.published == 'true' && contains(fromJSON(steps.publish.outputs.published-packages).*.name, '@mostrajs/cms')`.
  The file keeps its name, which npm's trusted publisher names.
- `labeler.yml` - one label per package from the files a PR changes, `package: cms` for
  `packages/cms/**`, through `changed-files` and `any-glob-to-any-file`. The branch prefix labels stay.

### Ignore files

`.gitignore` stays as it is. `.prettierignore` moves with the package, since `prettier` runs in the
package's folder.

### Integration tests

`docker-compose.test.yml` stays at the root, as one Postgres for every package, and the root's
`test:db:up` and `test:db:down` start and stop it. The tests themselves run in the package, with
`yarn workspace @mostrajs/cms test:integration:http`, or `yarn test:integration:http` inside
`packages/cms/`.

### Agent rules and documents

`AGENTS.md` splits in two, each rule kept in one file:

| Root `AGENTS.md` | `packages/cms/AGENTS.md` |
|---|---|
| What the repository holds, the packages and their paths | What the CMS is: the opening paragraph of today |
| Every "Always" rule that names no CMS path: git, skills, specs, lessons, renames, naming by role, caching, testing, steps, Tailwind classes, `yarn dev` | The rules on `src/shared/`, on server and Admin validation, on `LOG_PREFIX`, and on Admin texts with their i18n paths |
| The Medusa bump, which now moves every `@medusajs/*` of every package together | "Plugin Contract": the public contract and the rule before the first host |
| From "Plugin Contract": Medusa as dev and peer dependencies, every peer optional, yarn only | "Project Structure" of `src/` |
| "Ask First", "Never", "Validation Commands", "Skills", "Specification Repository Rules" | |

The Skill Router's `Files` column names package paths as `packages/*/src/api/**`, and repository paths
as today. A root rule reads "the package" where it read "the plugin" only where it applies to every
package.

Other documents:

- `SDLC.md` - "Release" describes tags and GitHub releases per package, the trusted publisher
  `mostrajs`, `mostra`, `release.yml` for each package, and the first version of a new package by hand.
  It names the old `v*` tags as the CMS's history. The gate runs at the root.
- `CONTRIBUTING.md`, `packages/cms/docs/development.md`, `packages/cms/docs/tests.md` - the commands
  name where they run: the root for the gate and Postgres, `packages/cms/` for `yarn dev`, yalc and the
  integration tests.
- The root `README.md` says what Mostra is, lists its packages with their npm links, and names MIT.

### The docs site

`mostra-docs/scripts/sync-docs.ts` changes in its own repository, on its own branch:

- `REPOSITORY_URL` becomes `https://github.com/mostrajs/mostra`.
- The release tag is the highest `@mostrajs/cms@<major>.<minor>.<patch>`. Until one exists, it is the
  highest `v<major>.<minor>.<patch>`.
- The docs folder is `packages/cms/docs` for a `@mostrajs/cms@*` tag, and `docs` for a `v*` tag.
- `CMS_DOCS_DIR` keeps pointing at a checkout's root, and the script picks the folder that exists.
- Links resolve from the repository's root, as they do today. A docs page that links to `SDLC.md` writes
  `../../../SDLC.md` once it sits in `packages/cms/docs/`, and the script resolves it to the root's
  `SDLC.md`. Today the script refuses a target starting with `../` (`fetchExistingPaths`), so its link
  resolution has to learn the package's folder.

### GitHub and npm, by hand

- The user renames the repository on GitHub and runs `git remote set-url origin https://github.com/mostrajs/mostra.git`.
  GitHub redirects the old URL, so nothing breaks before the rest lands. The name `mostrajs/cms` is
  never reused, or the redirect stops.
- The user replaces the trusted publisher of `@mostrajs/cms` on npm with `mostrajs`, `mostra`,
  `release.yml`, right before the next release PR is merged. OIDC sends the new repository's name, so a
  publication fails until the trusted publisher matches. npm validates a new connection only by a
  publish within 2 days, so it is not replaced ahead of time
  ([lesson](../../../lessons/npm-validates-a-new-trusted-publisher-only-by-a-publish.md)).
- The user creates the label `package: cms`, and renames the local folder if they want.

### Alternatives Considered

- **A repository per package:** every package repeats the tooling and the Medusa upgrades, and the
  provider contract and the toolkit cross repositories with no CI over both.
- **One version for every package, as Medusa's platform (`fixed`):** one tag `v<version>` and no change
  to the docs site, but each new option in media would release the CMS with nothing in it. The user
  expects media to grow faster than the CMS.
- **Turborepo, as Medusa uses:** it orders and caches builds across many packages.
  `yarn workspaces foreach --topological-dev` orders three packages with no new dependency.
- **A shared `tsconfig.base.json` now:** nothing shares it until a second package exists. The media
  spec adds it if media and the toolkit share settings.
- **`docker-compose.test.yml` in the package:** a second package would start a second Postgres on the
  same port.

## Contracts

- **The package:** its name, exports and contents do not change. `repository`, `homepage` and `bugs`
  point at `mostrajs/mostra`.
- **Tags:** `@mostrajs/cms@<version>` from the first release on. `v0.1.0` to `v0.2.2` and the
  `medusa-plugin-cms-*` tags stay as they are.
- **npm:** the trusted publisher of every package is `mostrajs`, `mostra`, `release.yml`.
- **The docs site:** reads `packages/cms/docs/` from the highest `@mostrajs/cms@*` tag.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| The release PR is merged before the trusted publisher names `mostra` | The publish job fails at npm, and nothing is published. After the fix, the job is re-run | P3.2, the job's log |
| The CMS is released before `mostra-docs` changes | The site keeps syncing `v0.2.2`, stale but not broken. Its change lands before the release | P3.1 before P3.2 |
| `mostra-docs` changes before the first `@mostrajs/cms@*` tag | It falls back to the highest `v*` tag and `docs/` | P3.1, `yarn sync:docs` |
| A CMS docs page links to a root file, such as `SDLC.md` (`docs/development.md` does) | The sync resolves it to the root's file and links it on GitHub. It does not fail on a missing file | P3.1, `yarn sync:docs` with `CMS_DOCS_DIR` |
| A root document links to `docs/tests.md` (`AGENTS.md`, `SDLC.md`, `CONTRIBUTING.md` do) | The link points at `packages/cms/docs/tests.md` | P2.2, every link resolves |
| A root script calls `foreach` on the root itself | `--no-private` leaves the root out, so the script does not loop | P1.2, the gate at the root |
| A generated migration under `packages/cms/` | `.prettierignore` keeps `format:check` off it, as today | P1.2, the gate at the root |
| The rename and the content changes land in one commit | `git status --short` shows `RM`, and the history of every file is lost | P1.1, `R` only before the commit |
| An upgrade of `@changesets/cli` renames the experimental option | Peer dependents get major bumps again | `SDLC.md` names the option to check on each upgrade |
| The tarball lacks the build | `pack:check` fails before publishing | P1.2, the user's `yarn build && yarn pack:check` |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| `medusa plugin:build` or the Admin bundle resolves a package differently from a workspace | medium | release | The user builds and packs once locally (P1.2), and the release checks the tarball | A host's install differs from the local one only in hoisting |
| A host linked through yalc still points at the old folder | low | development | `docs/development.md` names the new folder. The user re-runs `plugin:add` | None |
| The repository's URL changes in links outside the repository | low | marketing | GitHub redirects the old URL | A redirect breaks if `mostrajs/cms` is reused |

**Rollout:** one branch, `chore/monorepo`, holds Phases 1 and 2 in one PR. The GitHub rename goes first.
`mostra-docs` changes, and the npm trusted publisher is replaced, before the next release PR is merged. The next
release of `@mostrajs/cms`, brought by a feature or a fix, is the first from the workspace and checks
the whole chain.

**Rollback:** before the release, revert the merge on `develop`, rename the repository back, and point
the trusted publisher back to `cms`. After the release, the published version stays and any fix ships as
the next patch.

## Dependencies

- The user's GitHub and npm settings, listed under "GitHub and npm, by hand".
- The change in `mostra-docs`, in its own repository.
- No spec in `.ai/specs/cms/` depends on the repository's layout. Their paths stay valid inside
  `packages/cms/`.

## Acceptance Criteria

- [x] `git log --follow packages/cms/src/lib/index.ts` reaches the commits before the move.
- [x] The gate passes at the root with the commands of today.
- [x] `yarn build && yarn pack:check` passes at the root, and fails when a listed file is missing.
- [x] The next release PR publishes `@mostrajs/cms` with provenance, tags `@mostrajs/cms@<version>`,
      and creates the GitHub release `@mostrajs/cms@<version>`.
- [x] The docs site rebuilds after that release and shows its docs.
- [x] The npm page of `@mostrajs/cms` links to `mostrajs/mostra`, at `packages/cms`.
- [x] A PR that changes `packages/cms/**` gets the label `package: cms`.
- [x] Every rule of today's `AGENTS.md` sits in exactly one of the two files, and `yarn lessons:check`
      passes.

## Phasing

### Phase 1 - The workspace

**Goal:** the CMS lives in `packages/cms/`, and the root builds, checks and releases it.

**Prerequisites:** the GitHub rename.

**Exit gate:** the gate passes at the root, the user's `yarn build && yarn pack:check` passes, and both
workflows parse.

### Phase 2 - Rules and documents

**Goal:** the agent rules, the process and the docs describe the workspace.

**Prerequisites:** Phase 1.

**Exit gate:** `yarn lessons:check` passes, no document names a path that no longer exists, and the PR
of Phases 1 and 2 is merged into `develop`.

### Phase 3 - The first release

**Goal:** the next version of `@mostrajs/cms` ships from the workspace, and the docs site follows it.

**Prerequisites:** Phase 2, the change in `mostra-docs`, and the npm trusted publisher replaced right before the merge.

**Exit gate:** the acceptance criteria on the release, the tag and the docs site hold.

## Implementation Plan

### Phase 1

1. **P1.1 - Move the package**
   - **Outcome:** the package's files live in `packages/cms/`, byte for byte as before.
   - **Areas:** the files of "Moves to `packages/cms/`, unchanged".
   - **Changes:** `git mv` of each file into `packages/cms/`, committed alone. The root is not
     buildable at this commit, and P1.2 restores it on the same branch.
   - **Verification:** `git status --short` shows only `R` before the commit, and
     `git diff --cached -M --stat` shows no content change.
   - **Verified:** its checks pass.

2. **P1.2 - The root workspace**
   - **Outcome:** the root is a workspace whose scripts run every package.
   - **Areas:** root `package.json`, `README.md`, `LICENSE`, `packages/cms/package.json`,
     `scripts/check-pack.sh`, `.changeset/config.json`.
   - **Changes:** as "Root `package.json`", "`packages/cms/package.json`", "Pack check", "Changesets"
     and "Ignore files" describe. The user runs `yarn install` and moves `.env`.
   - **Verification:** the gate at the root, `bash -n scripts/check-pack.sh`, and, with `yarn dev`
     stopped, the user's `yarn build && yarn pack:check`.
   - **Verified:** the gate passes through the root's scripts. The user's
     `yarn build && yarn pack:check` passes, and `pack:check` fails on a missing file (user).

3. **P1.3 - The workflows**
   - **Outcome:** the release checks each package's tarball, the docs site rebuilds only on a CMS
     release, and PRs get a package label.
   - **Areas:** `.github/workflows/release.yml`, `.github/labeler.yml`.
   - **Changes:** as "Workflows" describes.
   - **Verification:** a YAML parse of both files, and the label on the PR of this branch.
   - **Verified:** PR #41 got the label `package: cms`, and the release workflow runs green.

### Phase 2

1. **P2.1 - Split `AGENTS.md`**
   - **Outcome:** repository rules at the root, CMS rules in `packages/cms/AGENTS.md`, each in one place.
   - **Areas:** `AGENTS.md`, `packages/cms/AGENTS.md`.
   - **Changes:** as "Agent rules and documents" describes, the Skill Router's paths included.
   - **Verification:** every rule of the old file found once in the two new ones, and every link in
     both resolves.
   - **Verified:** every relative link resolves. The move of `AGENTS.md` has a commit of its own.

2. **P2.2 - Process and docs**
   - **Outcome:** `SDLC.md`, `CONTRIBUTING.md` and the CMS's development and test docs name the
     workspace's commands and the release per package.
   - **Areas:** `SDLC.md`, `CONTRIBUTING.md`, `packages/cms/docs/development.md`,
     `packages/cms/docs/tests.md`, `.ai/agentic.config.json` when a path changes.
   - **Changes:** as "Agent rules and documents" describes.
   - **Verification:** `yarn lessons:check`, and a search for `mostrajs/cms` and root-relative `src/`
     paths across the documents.
   - **Verified:** every relative link resolves.

### Phase 3

1. **P3.1 - The docs site**
   - **Outcome:** `mostra-docs` syncs from `mostrajs/mostra`, by the new tag and with the `v*` fallback.
   - **Areas:** `mostra-docs/scripts/sync-docs.ts`, and the docs that describe it there.
   - **Changes:** as "The docs site" describes, by that repository's rules.
   - **Verification:** `yarn sync:docs` before the release, through the `v*` fallback, and with
     `CMS_DOCS_DIR` on a checkout of this branch.
   - **Verified:** the docs site links its pages to `packages/cms/docs/` in `mostrajs/mostra`, which only
     a `@mostrajs/cms@*` tag gives.

2. **P3.2 - The next release**
   - **Outcome:** the first release from the workspace, of the first feature or fix after the move.
   - **Areas:** the release PR, npm, GitHub releases, the docs site.
   - **Changes:** the maintainer merges the release PR. The move itself adds no changeset.
   - **Verification:** the acceptance criteria on the release, the tag and the docs site.
   - **Verified:** `@mostrajs/cms` 0.2.3, 0.2.4 and 0.3.0 shipped from the workspace, each with its tag
     and GitHub release `@mostrajs/cms@<version>`. The npm page of 0.3.0 links to `mostrajs/mostra`, at
     `packages/cms`.

## Changelog

- 2026-12-09 - Closed: Phase 3 verified on the releases 0.2.3 to 0.3.0 (user). Status `done`, moved to
  `.ai/specs/ended/repository/`.
- 2026-12-06 - The npm trusted publisher is replaced right before the next release PR, not after the
  rename: npm validates a new connection only by a publish within 2 days (user). The connection made
  today is left to lapse.
- 2026-12-06 - No release of its own: the move adds no changeset, and the next CMS release is the first
  from the workspace (user). P1.4 dropped.
- 2026-12-06 - `.gitignore` needs no change: the migrations rule was `.prettierignore`'s, which moves
  with the package. Status `active`, Phase 1 started.
- 2026-12-06 - Spec written. One repository `mostrajs/mostra`, a version per package, the CMS's move and
  first release in scope, and media and the form toolkit in a spec of their own (user).

## Short Tracker

- `done` - Phases 1 to 3
