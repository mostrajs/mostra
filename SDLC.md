# Software delivery process

## Purpose

This file documents how work reaches `develop` and how `develop` is released to npm in this repository.
Every package under `packages/` follows it, and each is released on its own version. The agent skills configured in
[.ai/agentic.config.json](.ai/agentic.config.json) enforce the parts they cover; humans read the process
here.

This repository runs the process **without autonomous agents**. No skill claims work, commits, or merges on
its own; every outward action is taken by a human or after explicit approval, per `Ask First` in
[AGENTS.md](AGENTS.md).

## Roles

- **Author** - the human or agent who writes the change.
- **Reviewer** - reads the diff before the commit. The rules in [CODE_REVIEW.md](CODE_REVIEW.md) apply
  whether the reviewer is a human or a skill.
- **Maintainer** - owns the config and this document, and decides when the plugin is published.

## Work lifecycle

| Stage | What happens | Driven by | Done when |
|---|---|---|---|
| Shaping | An idea is talked through before anything is built: the problem is questioned, alternatives are weighed, and the conversation ends in a decision. Non-trivial work gets a spec. | A human, `codee-spec-writing` | A decision, or a spec draft |
| Spec review | The spec is checked structurally, then against Medusa-specific technical rules. | `codee-spec-writing` review, then `codee-spec-review-medusa` | Spec approved |
| Implement | Locate the minimal change surface, then implement with the test the change owes and run the validation gate. | `codee-root-cause` for a bug, then `codee-medusa-testing` for the test layer | Gate passes |
| Review | Read the diff against [CODE_REVIEW.md](CODE_REVIEW.md) while it is still uncommitted. | A human, or a skill | No blocker left |
| Land | Commit on a topic branch, write the branch's changeset when the PR is about to open, and merge it into `develop` when asked. | A human, `codee-medusa-plugin-delivery` for the changeset | Merged into `develop` |
| Verify in a project | With `yarn dev` running, walk through the change in a project linked through yalc. | A human | Works in the project |

## Definition of Ready

Work is ready when these answers are in its brief or a spec it links:

- the problem or need, and who has it;
- the expected outcome, and how it will be checked;
- what is out of scope;
- open questions, each marked blocking or non-blocking, with no blocking question left unanswered.

A spec under `.ai/specs/` also supplies the acceptance criteria, the main unhappy paths, the impact on data
and public contracts, and the dependencies. For a bug, ready means reproducible.

## Landing a change

CI in `.github/workflows/ci.yml` runs the gate on every pull request into `develop`, and
`.github/workflows/pr-labeler.yml` labels it by its branch prefix (`.github/labeler.yml`). A pull
request that changes only `.md` files skips the steps of the gate, which checks no Markdown, and its
required checks still pass.

Run the validation gate, have the diff looked at while it is still uncommitted, then commit.

Branches:

- `develop` - the default branch; every release is cut from it. There is no `main`.
- Topic branches - `feat/<name>`, `fix/<name>`, `refactor/<name>`, `chore/<name>`, `docs/<name>`,
  `deps/<name>`, `breaking/<name>`; the prefix gives the PR its label.
- A topic branch is named after what it delivers to the package, the feature or the fix, never after
  the spec work along the way. A feature's decisions, steps and tracker go on the feature's branch:
  `feat/rich-text-formats`, not `docs/rich-text-phase-3-decisions`. A `docs/` branch holds a change of
  docs or specs alone.

A topic branch reaches `develop` through a PR: `yarn pr:create` opens it, titled with the branch's first
commit subject - a conventional commit - and with `.ai/pr-description.md` from
`codee-generate-pr-description` as its body when it exists. The template in
`.github/PULL_REQUEST_TEMPLATE.md` asks for What, Why, How and Testing.

The PR's title names what the branch delivers, the feature or the fix, never a spec, a sub-spec, a phase
or a spec's close: a spec closes inside the PR of its work. The branch's first commit subject becomes the
title, so it follows the same rule. A `docs/` PR that changes specs alone names the change it makes to them.

A PR has one subject for a host developer, so its changeset has one too. A rename of public names goes in a PR of its own, apart from a new feature.

A branch with a user-facing change carries one changeset, whose text becomes the release note. It is
written once, when the person says the PR is about to open, not with each commit or spec step. It is
written from three sources:

- the branch's commits against `develop`, for what changed
- the package's last release tag, `@mostrajs/<package>@<version>`, for what a host already has, so a
  behaviour change names only what an upgrade takes away or asks for
- the changesets already on `develop`, which the new one joins in the same release.

Changesets are not merged before a release, so each PR leaves all of them correct:

- **A pending changeset stays true.** When a PR changes something a changeset on `develop` describes, the PR corrects that changeset too. Before the PR opens, search `.changeset/` for every public name it renames or removes.
- **The next step of an unreleased feature goes into the feature's own changeset**, not into a new one, so a host reads about the feature once, as it is released.
- **A changeset with "Behaviour changes" is at least a `minor`.** A `patch` asks nothing of a host.
- **A feature released in steps says what is missing**, such as a part the Admin does not show yet.

The version bump follows "Plugin Contract" in the package's `AGENTS.md`, such as [packages/cms/AGENTS.md](packages/cms/AGENTS.md), and a breaking change also says so in its commit message.

A change that renames files carries the rename in its own commit, before the content edits, per
[AGENTS.md](AGENTS.md).

An agent commits only when the person asks it to, and says where the change went.

### Docs

The docs site, `mostrajs.com`, builds the CMS pages from `packages/cms/docs/` on `develop`. A page is
live as soon as it is merged, so the docs of a change wait for the release that ships it:

| The change | Its docs | Merged |
|---|---|---|
| A feature, from `feat/<name>` | A PR from `docs/feat-<name>` | After the release that ships the feature |
| A fix that changes what a host sees, from `fix/<name>` | A PR from `docs/fix-<name>` | After the release that ships the fix |
| A page wrong about what is already released | A PR from `docs/<name>` | When it is ready |
| A page of a feature not released yet | A commit on the branch of that feature's docs | With the feature's docs |

The PR of the feature or the fix changes nothing in `packages/cms/docs/`. A docs PR needs no changeset
and no release.

The branch name pairs the two PRs. `docs/feat-<name>` pairs with the newest PR from `feat/<name>`, and
`docs/fix-<name>` with the newest PR from `fix/<name>`, so an older PR of a reused name never counts.
On such a branch, `yarn pr:create` links the paired PR in the body. After a release,
`scripts/comment-ready-docs-prs.sh` comments on each open docs PR whose paired PR is merged.

`.github/workflows/docs-site.yml` rebuilds the site on every push to `develop` that changes
`packages/cms/docs/`.

## Validation gate

Every change passes the full gate before it lands, run at the root, which runs each script in every
package, in this order:

- `yarn build`, as the packages are checked against each other's built files, or `yarn build:types` beside a running `yarn dev`
- `yarn lint`
- `yarn typecheck`
- `yarn typecheck:admin`
- `yarn format:check`
- `yarn test:unit`

Any non-zero exit fails the gate and blocks the commit. A linked project sees a change through the user's
`yarn dev`, which has to be stopped before `yarn build`, per [AGENTS.md](AGENTS.md).

**The Admin's browser tests run apart from the gate.** `.github/workflows/admin-tests.yml` runs them on a pull request that changes a form or the tests, and by hand on any branch. Their result is not a required check, so read it before a merge. What starts them and how to read a failure is in [their README](packages/cms/integration-tests/admin/README.md#in-ci).

**The other integration tests are manual.** They run in the package's folder against its test module and the
Docker Postgres that `yarn test:db:up` starts at the root, when the risk is real, and the report says so.
The CMS's are in [CONTRIBUTING.md](CONTRIBUTING.md#testing-the-cms).

## Dependency alerts

Dependabot reports known vulnerabilities in the packages of `yarn.lock`, and opens a PR when it can update one. Most of these packages come through Medusa or the development tools, so the list is rarely empty. Where a package comes from decides what to do:

| The vulnerable package is | What to do | Whom the fix reaches |
|---|---|---|
| In the `dependencies` of a package, such as Lexical | Update it at once, and release a patch with a changeset | Every host that updates the package |
| In `devDependencies`, such as `vite` | Merge Dependabot's PR | This repository only |
| Brought by another package, with the fix in the range that package allows | Merge Dependabot's PR, which changes only `yarn.lock` | This repository only, as a host has its own lockfile |
| Brought by another package, with the fix outside that range | Wait for a new version of that package | A host, when it updates that package, such as Medusa |

- **A Dependabot PR is merged when CI passes**, one package per PR. A PR that updates `@medusajs/*` is the exception, as those packages move together in a Medusa version bump.
- **Check a critical alert when it appears**, even for a package another one brings. When the vulnerability can be used through Mostra's code, tell the hosts. Once Medusa ships the fix, raise the lowest Medusa version in `peerDependencies`.
- **Do not force a version with `resolutions`.** Yarn reads it only from the root of the installed project, so it never reaches a host, and the tests would run on versions a host does not have.
- **Read the full list on a Medusa version bump.** On other days, the filter `is:open relationship:direct` shows the alerts of the packages this repository declares itself.

### Pinned actions

Every action in `.github/workflows/` is pinned to a full commit SHA, with its version in a comment: `actions/checkout@<sha> # v7.0.1`. The owner of an action can move a tag or a branch to other code, but never a SHA. This matters most in `release.yml`, whose `publish` job can publish to npm.

- **A new action is pinned the same way**, to the commit of a release.
- **Dependabot opens a PR when an action has a new release**, as `.github/dependabot.yml` says. Before the merge, check that the SHA is the commit of that release in the action's own repository.
- **CI does not run `release.yml`.** After a merge that changes it, read the `Release` run on `develop`.

## Release

`.github/workflows/release.yml` releases from `develop`; nobody versions, tags or publishes by hand.

**At most two releases a week**, unless something is urgent. A change that only touches the docs gets no
release, as the docs site builds from `develop` ([Docs](#docs)).

1. While `develop` has changesets, every push opens or rewrites one PR, `chore: release`, from
   `changeset-release/develop`. For each package with changesets, it holds the next version in the
   package's `package.json`, the new section of its `CHANGELOG.md` - each entry linked to its PR, commit
   and author by `@changesets/changelog-github` - and the consumed changesets. A package without
   changesets keeps its version.
2. The maintainer reads that PR - the version, the section, and the comment with the text of the GitHub
   release - and merges it when the release is wanted. GitHub runs no CI on a PR the workflow opened; when branch
   protection requires CI, close and reopen the PR.
3. The merge leaves `develop` without changesets, so the workflow builds every package, checks each
   tarball with `yarn pack:check`, and publishes to npm each version npm does not have yet, through
   trusted publishing (OIDC, with provenance). For each, it tags `@mostrajs/<package>@<version>` and
   creates the GitHub release of that name, with the text the release PR showed.
4. The workflow comments "Ready to merge" on each open docs PR whose feature or fix is now released
   ([Docs](#docs)). The maintainer merges them, and each merge rebuilds the docs site.

**The text of the GitHub release.** The `CHANGELOG.md` section is the full list, and the GitHub release says what matters in it. `tools/release-notes/` builds that text from the changesets, so it is written and reviewed in the PR of each change. The release PR shows the whole text in a comment, and its merge approves it. To change the text before that, edit the changeset on `develop`.

A changeset opens with one sentence, and these groups follow it. Each group is a bold label on a line of its own, and only the groups that apply are written:

| Label | What it has | Where it shows in the GitHub release |
|---|---|---|
| `**Summary**` | One or two sentences on the release as a whole | At the top, with no heading |
| `**Run migrations**` | The command | **Run migrations** |
| `**Breaking: <title>**` | A change that asks something of a host: a quote that starts with "Affects" and says whom, then what to do, with the code before and after | **Highlights**, first, marked as breaking |
| `**Highlight: <title>**` | A change a host notices, with code where there is code to write | **Highlights** |
| `**Behaviour changes - read before upgrading**` | Every change to make, in full | A link to the changelog. Without a **Breaking** group, the first sentence of the changeset is listed too |
| `**Features**`, `**Fixes**`, `**Other changes**` | One line per change | The part of the same name, with the link of the PR |
| `**Details**` | The rest of a highlight, such as each new option | Only in the changelog |

- A group of one-line changes left empty takes the changeset's first sentence. A changeset with no such group and no highlight is listed under **Other changes**.
- A change is in a highlight or in **Features**, not in both.
- A label not in the table fails the `version` job, so a typo never loses a text.

To read the text of any version, run `node tools/release-notes/build-release-notes.mjs packages/cms <version>`. When the last step of a release fails, the npm package is out and the GitHub release has the changelog section as its text. Then write the output of that command to it by hand, with `gh release edit`.

A push to `develop` with no changesets runs the same job, which builds and checks every package and
publishes nothing, as every version is already on npm.

Changesets bumps a package whose peer is released only when the new version leaves the peer's range
(`onlyUpdatePeerDependentsWhenOutOfRange` in `.changeset/config.json`). The option is experimental, so
check it on every upgrade of `@changesets/cli`.

A failed publish job is re-run: `changeset publish` skips a version npm already has. A broken version is
deprecated with `npm deprecate` and fixed in a patch.

**The first version.** npm publishes a package's first version only with a credential, never through
OIDC, and its trusted publisher can be set only on a package that exists. So `0.0.1` is published once
by hand, from the maintainer's machine, and deprecated as a placeholder; the trusted publisher
(`mostrajs`, `mostra`, `release.yml`) is set on npm right before the release PR of `0.1.0` is merged, as
npm expects its first publish within 2 days. It has **Allow `npm publish`** checked, as `changeset publish`
publishes directly and a connection that only stages fails with a 403:
[a-trusted-publisher-publishes-directly-only-with-npm-publish](.ai/lessons/a-trusted-publisher-publishes-directly-only-with-npm-publish.md).
Every package has its own trusted publisher, with the same three values and the same checkbox. No npm
token is stored anywhere.

**A changed trusted publisher.** npm cannot edit a trusted publisher. A new repository or workflow name
means a new connection, which npm validates only by a publish within 2 days, even for a package that
already has versions. So the connection is replaced right before the next release PR of that package is
merged, never ahead of time. Why:
[npm-validates-a-new-trusted-publisher-only-by-a-publish](.ai/lessons/npm-validates-a-new-trusted-publisher-only-by-a-publish.md).

**Earlier tags.** The repository was `mostrajs/cms`, with one package at its root, until 2026-12-06.
`v0.1.0` to `v0.2.2` are the releases of `@mostrajs/cms` from that time. The plugin was published as
`@codee-sh/medusa-plugin-cms` up to `0.1.1` before that, and its tags carry the prefix
`medusa-plugin-cms-`. That package is deprecated.

## Amending this process

This document and [.ai/agentic.config.json](.ai/agentic.config.json) describe the same process: change them
together, and re-run the `codee-setup-agent-pipeline` skill when the toolchain changes.
