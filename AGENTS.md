# AGENTS.md

Operational guide for AI agents working in this repository.

The repository holds the Mostra packages, each in a folder of its own under `packages/`, in one Yarn
workspace. The rules below apply to every package. Each package adds its own in its `AGENTS.md`:
[packages/cms/AGENTS.md](packages/cms/AGENTS.md) for `@mostrajs/cms`,
[packages/rich-text-lexical/AGENTS.md](packages/rich-text-lexical/AGENTS.md) for
`@mostrajs/rich-text-lexical` and [packages/admin-ui/AGENTS.md](packages/admin-ui/AGENTS.md) for
`@mostrajs/admin-ui`.

Rules are grouped by the authority they carry: `Always` is the default, `Ask First` needs the user's
explicit approval, `Never` has no exception. The process around them is in [SDLC.md](SDLC.md), and review
rules are in [CODE_REVIEW.md](CODE_REVIEW.md).

---

## Always

- **MUST check `git status`** before editing, and preserve existing user changes.
- **MUST match the task against every applicable row in the Skill Router,** by the task and by every
  file it changes or reviews, through the router's `Files` column. A single task often maps to multiple
  rows. Load them all, and report any unavailable skill and any file no row matches.
- **MUST read the `AGENTS.md` of every package the task changes** before changing code in it.
- **MUST check `.ai/specs/`** before implementing any non-trivial feature. Follow `codee-spec-writing` for
  spec creation, updates, lifecycle changes, and review workflows.
- **MUST review code with `codee-code-review`** when the user asks for a review, in any language and
  whatever the words. A review built into the agent runs only when the user calls it by its command.
- **MUST read the branch's review note** before fixing what a review found: [CODE_REVIEW.md](CODE_REVIEW.md#keeping-the-findings).
- **MUST inspect the existing implementation** and related tests before deciding where to make changes.
- **MUST identify the smallest focused change** that satisfies the request. Prefer what Medusa already
  provides over a helper, and add a file only when the current step needs it.
- **MUST build only what the current step uses, in small units.** Code for a later step waits for it,
  checks and resolution included. A function does one job: one that finds, checks and builds in
  one body is split into named helpers. What a file holds and when a helper gets a file of its own:
  `codee-ts-code-conventions`, `references/code-layout.md`.
- **MUST design for the foreseeable future, not only for today.** "Nothing needs it now" is no argument
  for leaving a case out of a contract or for placing code where the next known consumer cannot reach
  it. Weigh an option by whether the cases the specs already name fit without a move or a break. This is
  no licence for features nobody asked for: build what the task needs, shaped so the next case fits.
- **MUST check how established headless CMSs shape a contract before designing one** - their config
  keys, a function's params and their names - and take the proven shape, adapted to how Medusa works.
  The maintainer's analyses sit in `.ai/specs/references/local/`, which stays out of the repository;
  read them when the folder exists. A spec states why its contract takes or leaves the common shape.
- **MUST keep a `.tsx` file to one component and its props type.** A function, a Lexical `$` function,
  a hook or a data table the component needs goes to a `.ts` file of its own beside the components -
  `utils/`, `hooks/`, `extensions/` for Lexical extensions - one subject per file, named after its
  export, so a component file only renders. A list that configures a component, such as a toolbar's
  controls, may sit beside it as a `.ts` file, as a table's `columns` does.
- **MUST keep the plugin generic.** It names no collection, block or model of any project; all of that
  comes from the config and the models it reads. Its tests run on `Test*` models of their own.
- **MUST name a project that uses the plugin by its role, never by its name.** A project the plugin runs
  in is the host, the one it is built alongside is the first host, and their parts are the host's backend
  and storefront; the plugin is the plugin. No project, repository or client name goes into code, tests,
  specs, lessons or commit messages. A path inside a host is written from the host's root, with the host
  named by role: `apps/backend/src/cms/config.ts` in the first host.
- **MUST name a package's table `mostra_<package>_<thing>`,** such as `mostra_cms_version`, and its module key
  `mostra_<package>`. The host, Medusa and other plugins share the database and the container, and these
  names must not meet theirs. What Medusa derives from the table's model has the prefix too: the model
  constant and its file, the service key, the generated methods, the Query and link names. Code has
  none: steps, workflows and their input, a service's own methods, types, routes and events. Why:
  [sub-table-prefix](.ai/specs/cms/ended/2026-12-06-sub-table-prefix.md).
- **MUST start every name a package puts among a host's fields with `mostra_`,** with no package name after it: a
  column or a relation of a host's model, and a key of a document or a block in a request or an answer, such as
  `mostra_status` and `mostra_block_type`. A host cannot use the prefix, and the CMS refuses a table, a column, a
  relation or an area that does. New data goes to a table of the package first. It becomes a column of the
  host's model only when a list filters or orders by it, and is required only when the host turns its feature
  on. Why: [sub-column-prefix](.ai/specs/cms/ended/2026-12-07-sub-column-prefix.md).
- **MUST NOT cache or copy data only to avoid re-reading it.** Read a field where it is needed instead of
  building a map or buffer of values that already sit in memory; keep extra state only when the logic
  needs it (dedupe, collision detection, an index a diff walks).
- **MUST write everything in English**: code, comments, variable names, and documentation.
- **MUST record non-obvious findings** as one kebab-case record in `.ai/lessons/` plus one row in the
  [.ai/lessons.md](.ai/lessons.md) catalog. Route the task through the catalog and open only the records
  that match; never bulk-read `.ai/lessons/`.
- **MUST keep a moved file recorded as a rename.** A move and its edits may share one commit. After
  `git add`, `git status --short` must show the file as `R`, not as `D` plus `A`. When it shows `D` plus
  `A`, the edit is too large for git to see the rename: commit the move alone first, then the edit. A file
  of one line whose line changes is never detected as a rename:
  [git-loses-the-rename-of-a-one-line-file-whose-line-changes](.ai/lessons/git-loses-the-rename-of-a-one-line-file-whose-line-changes.md).
- **MUST keep one authoritative source per topic.** A rule or a convention is explained in full in exactly
  one file; every other file carries the trigger and a link to it.
- **MUST present a feature from a newer framework version as an option, not a constraint.** When something
  the task needs exists only in a newer Medusa version than the installed one, say so plainly and let the
  user weigh the upgrade.
- **MUST, on a Medusa version bump,** read the GitHub release page of every release in the range, move every `@medusajs/*` dev and peer dependency of every package to the new version together, run the gate and the linked project's tests, prune the lessons per `codee-lessons`, "Pruning", read the open Dependabot alerts per [SDLC.md](SDLC.md#dependency-alerts), and take the bump steps each package's `AGENTS.md` lists.
- **MUST keep shared rules in the repository.** A working rule belongs in this file or a `.ai/lessons/`
  record, never in an agent's private memory.
- **MUST report a proposed skill change** at the end of the task whenever a skill stood in the way of the
  work: the user overrode one of its rules, the work filled a gap it leaves, or the code or an installed
  package proved one of its statements wrong. Name the skill, the file, the change and why. A change that
  holds for every project goes to the skill, in codee-skills. A change for this repository only goes to
  this file or a lesson.
- **MUST call `clear({ key })` before `set`** on any Caching Module key meant to be replaced, and make test
  cache mocks reject writes over a live key. Why:
  [clear-a-cache-key-before-rewriting-it](.ai/lessons/clear-a-cache-key-before-rewriting-it.md).
- **MUST load `codee-medusa-testing`** before writing or reviewing a step, workflow, module service, API
  route, or exported util. It names the test layer, the runner, and the file location for that change.
- **MUST call Query and module services in steps only, and reach data through a workflow, reads
  included** - `codee-medusa-backend-conventions`, `references/workflows-and-steps.md`, "Where data is
  read and written".
- **MUST use in the Admin only Tailwind classes the dashboard or `@medusajs/ui` already use.** A project's
  Admin never scans the plugin's built bundle, so a class only the plugin uses is never generated, and
  `yarn dev` hides it. Why and what to use instead:
  [the-admin-styles-no-class-only-the-plugin-uses](.ai/lessons/the-admin-styles-no-class-only-the-plugin-uses.md).
- **MUST let the user's `yarn dev` carry a change to a linked project.** Do not run `yarn build` while it
  runs: a build cuts the link `yarn dev` makes to the Admin source until `yarn dev` starts again. To
  refresh the declarations the project typechecks against, run in the package's folder
  `yarn build:types`, then `yalc publish --push --no-scripts`. Why:
  [yarn-dev-serves-the-plugin-admin-from-its-source](.ai/lessons/yarn-dev-serves-the-plugin-admin-from-its-source.md).

---

## Dependencies

What a package exports and how it is versioned is its public contract, in its `AGENTS.md`.

- **Medusa packages** are `devDependencies` at the installed version and `peerDependencies` from that
  version within 2.x, `^<version>`, so a project on a later 2.x release installs without peer warnings.
  Declare nothing Medusa or the dashboard already brings with yarn, such as `@tanstack/react-query`,
  `react-router-dom` or `@medusajs/js-sdk`.
- **Every peer is optional** in `peerDependenciesMeta`, a new one included. A host's backend holds each
  through Medusa and the dashboard. A storefront installs a package for its storefront entries, such as
  `@mostrajs/cms/shared`, and needs none of them: a required peer would bring Medusa's backend into it.
  `react` takes every major a host may run, the Admin's 18 and a storefront's 19. `dependencies` hold only
  what no host brings, such as Lexical in `@mostrajs/rich-text-lexical`. Why:
  [sub-storefront-rendering](.ai/specs/cms/ended/2026-11-29-sub-storefront-rendering.md). The one exception
  is `@mostrajs/cms` in a package that extends the CMS, such as `@mostrajs/rich-text-lexical`: it is a
  required peer, as the package does not run without it. The CMS's own peers stay optional, so it brings no
  Medusa into a storefront.
- **yarn only.** A pnpm command here moves the dependencies aside. Why:
  [pnpm-in-the-plugin-hides-its-medusa-cli](.ai/lessons/pnpm-in-the-plugin-hides-its-medusa-cli.md).

---

## Ask First

- **Before implementing anything.** Describing, analyzing, reviewing, and planning are the default. Create
  or edit files only after an explicit instruction to implement. When in doubt, describe the change and
  wait for approval.
- **Before committing or pushing.** Commit only when the user explicitly asks for it. The request covers
  the commit it asks for and nothing past it. Finish the change, report it, and wait to be asked again.
- **Before pushing, opening a PR, or merging the release PR.** The merge of the release PR publishes to
  npm (SDLC.md, "Release"); only the maintainer merges it. Nothing is published by hand.
- **Before adding a production dependency.** Check what Medusa already ships and reuse that instead.
- **Before reducing scope, changing architecture, or touching code outside the active spec.**

---

## Never

- **Never run `yarn install`, `yarn dev`, `medusa develop`, or another long-running or dependency-install
  command**, here or in a linked project. The user runs them; tell them what to run and what to check.
- **Never create or run migrations**, here or in a project using the plugin. Schema belongs to the user,
  a test module's included: the CMS's in `packages/cms/integration-tests/modules/test-content/migrations/`
  come from the user's `yarn test:db:generate`.
- **Never import from a project.** A project depends on the plugin, not the other way round.
- **Never refactor code outside the task scope.**
- **Never claim a change is ready to merge** on the strength of a check that was not run.
- **Never edit `.ai/specs/ended/` or `.ai/specs/implemented/`.** They are a frozen archive, with the one
  exception "Specification Repository Rules" states.
- **Never edit an installed skill.** The copies under `.agents/skills/`, and the `.claude/skills/` symlinks
  to them, are overwritten by the next install. A change to a skill belongs in the
  [codee-skills](https://github.com/codee-sh/codee-skills) repository.

---

## Validation Commands

Run them at the root. Each runs the script of the same name in every package that has it, and `yarn test:unit` runs the tests of `tools/` too.

| Check | Command |
|------|---------|
| Build of the packages | `yarn build`, before the checks below, or `yarn build:types` beside a running `yarn dev` |
| Lint | `yarn lint` |
| Typecheck | `yarn typecheck` |
| Admin typecheck | `yarn typecheck:admin` |
| Format | `yarn format:check` |
| Unit tests | `yarn test:unit` |
| Tarball holds the build | `yarn pack:check`, after `yarn build` |
| Lessons catalog | `yarn lessons:check` |

### Policy

- The packages are checked against each other's built files: the CMS reads those of `@mostrajs/admin-ui`, the
  editor's package those of both, and the CMS's test app those of the editor. So a build runs first, after every
  change that another package reads. `yarn build` needs the user's `yarn dev` stopped. `yarn build:types` is safe
  beside it: it builds `@mostrajs/admin-ui` and writes only the declarations of the two plugins, whose
  JavaScript `yarn dev` writes.
- Validate changes once after a logical batch of edits.
- **MUST run one check at a time,** the next after the one before it ends, as checks run together have slowed the
  user's computer down (user, 2026-12-26). Run Jest through the package's scripts, which have `--runInBand`: Jest
  called on its own starts almost as many processes as the computer has cores. To save time, run single test files
  while you work, and the whole suite once at the end.
- Report warnings separately and resolve all new validation errors introduced by the change.
- Report what you actually ran and what it returned. Naming a check you did not run, with the reason, is a
  complete answer.
- When a check fails for a reason that predates the change, report it explicitly.
- HTTP, workflow and module integration tests and `yarn test:admin` run in the package's folder, when a
  step's verification asks for them (user, 2026-12-16). The agent asks once, with the test files and the
  commands, and runs them after a yes. It runs single files while it works, and the whole `yarn test:admin`
  once, at the end of a phase. Only one run goes at a time, as the runs share the database.
- The agent starts the test database itself, with `yarn test:db:up` at the root (user, 2026-12-16).
  `yarn test:db:generate` is the user's.
- Unit tests stay the agent's routine check. The CMS's test app is `packages/cms/medusa-config.ts`, with
  the test module in `packages/cms/integration-tests/modules/test-content/`. How to run and extend its
  tests is in [CONTRIBUTING.md](CONTRIBUTING.md#testing-the-cms).
- A change of how a form of the Admin behaves changes, adds or deletes its scenario in
  `packages/cms/integration-tests/admin/` in the same change (user, 2026-12-15). Where a scenario goes and
  what it is called is in its [README](packages/cms/integration-tests/admin/README.md).
- `yarn test:admin` passes before a PR that changes `packages/cms/src/admin/`, `packages/rich-text-lexical/src/` or `packages/admin-ui/src/` is opened (user, 2026-12-15).
  CI does not run it, so the agent asks to run it, as above, and reports the result.

---

## Skills

Skills extend the agent with task-specific guidance, checklists, and reference material. They are installed
under `.agents/skills/`. If the task matches a skill's description, load it before starting, without
waiting to be asked. `SKILL.md` specifies which references to load for a given subtask.

### Skill Router

| Task | Files | Skills |
|------|-------|--------|
| Medusa backend | `packages/*/src/api/**`, `packages/*/src/workflows/**`, `packages/*/src/modules/**`, `packages/*/integration-tests/modules/**` | `codee-medusa-backend` |
| Medusa Admin UI, including forms, and where a file goes in `src/admin` | `packages/*/src/admin/**`, `packages/*/src/admin-extensions/**`, `packages/admin-ui/src/**` | `codee-medusa-admin-dashboard` |
| Bug report, before proposing or writing a fix | | `codee-root-cause` |
| TypeScript implementation or review, naming a function or a file, placing a helper | `**/*.ts`, `**/*.tsx` | `codee-ts-code-conventions` |
| Any Medusa backend file - where it goes, what it is named, its JSDoc, what a step accepts and returns - and the plain functions beside it | `packages/*/src/api/**`, `packages/*/src/workflows/**`, `packages/*/src/modules/**`, `packages/*/src/lib/**`, `packages/*/src/shared/**`, `packages/*/src/types/**` | `codee-medusa-backend-conventions` |
| Test for a Medusa step, workflow, module, API route, or util | `**/__tests__/**`, `packages/*/integration-tests/**`, and a new export that owes a test | `codee-medusa-testing` |
| Plugin tooling, release, npm publication, CI, integration test app, yalc, changeset text | `.changeset/**`, `.github/**`, `scripts/**`, `tools/**`, `package.json`, `packages/*/package.json`, `packages/*/medusa-config.ts`, `docker-compose.test.yml`, `SDLC.md`, `CONTRIBUTING.md` | `codee-medusa-plugin-delivery` |
| Plugin README, `docs/` pages, package name, description and keywords, GitHub description and topics | `README.md`, `packages/*/README.md`, `packages/*/docs/**`, `packages/*/package.json` | `codee-medusa-plugin-docs`, `codee-technical-writing`, `codee-writing-style` |
| Any other prose, in English or Polish: a spec, a note, a lesson, a PR description, a brand file | `.ai/**/*.md`, `.changeset/*.md`, `AGENTS.md`, `packages/*/AGENTS.md`, `CODE_REVIEW.md`, `SDLC.md`, `CONTRIBUTING.md` | `codee-writing-style` |
| User-facing UI text | `packages/*/src/admin/**/i18n/**`, `packages/admin-ui/src/i18n/**`, and a message the Admin shows from `packages/*/src/admin/**`, `packages/*/src/shared/**`, `packages/*/src/lib/**` or `packages/*/src/api/**` | `codee-ui-copy` |
| Write or restructure specifications | `.ai/specs/**` | `codee-spec-writing` |
| Review a Medusa specification | `.ai/specs/**`, when a spec is reviewed | `codee-spec-review-medusa` |
| Working notes, including exploration for one spec module | `.ai/notes/**` | `codee-spec-notes` |
| Non-obvious finding worth recording, or looking one up | `.ai/lessons/**`, `.ai/lessons.md` | `codee-lessons` |
| Code review of any scope: a change, the code a spec built, a domain, files, or a folder | the scope the user names | `codee-code-review` |
| Pull request description | `.ai/pr-description.md` | `codee-generate-pr-description` |
| New agent skill | | `codee-skill-creator` |
| Configure or re-configure the agent pipeline | `.ai/agentic.config.json` | `codee-setup-agent-pipeline` |

---

## Specification Repository Rules

- Working notes never live in `.ai/specs/`: they go to `.ai/notes/{topic}/`, and a spec never depends on
  one. `codee-spec-notes` owns the rule. A review's note goes to `.ai/notes/reviews/`, as
  [CODE_REVIEW.md](CODE_REVIEW.md#keeping-the-findings) says. An idea for later is no note: it goes to
  taskforce, or to the follow-ups of the main spec of its module.
- Create or update a spec for a new module, significant feature, architecture change, or change to APIs,
  data models, workflows, or cross-module behavior. Skip typo-only edits, small bug fixes, and isolated
  refactors with no behavior change.
- Pending, draft, active, and partially implemented specs live in their module folder under `.ai/specs/`.
- Closed sub-specs live in the module-local `ended/`. When a module has no active sub-specs, move the whole
  folder to `.ai/specs/ended/`, with `git mv`.
- `ended/` and `.ai/specs/implemented/` are a frozen archive: never edit a file there again, except to
  replace a project's, repository's or client's name with the host's role (see "MUST name a project that
  uses the plugin by its role"): the repository goes public without its history, so its files carry no
  such name.
- **Every spec has a `**Task:**` line.** The agent keeps the task in step with taskforce.
- Keep the active spec's status, implementation plan, tracker, risks, and changelog synchronized with
  implementation.
- Split a phase into sub-phases (`1a`, `1b`, ...). Each is a few steps and ends in something the user can
  try; write the detailed steps of a sub-phase only when it is next, and list later ones by their goal.
- `codee-spec-writing` is the source of truth for document types, naming, templates, required sections,
  phasing, and tracker shape.

---

## Project Structure

```
packages/
├── admin-ui/      - @mostrajs/admin-ui, its structure in packages/admin-ui/AGENTS.md
├── cms/           - @mostrajs/cms, its structure in packages/cms/AGENTS.md
└── rich-text-lexical/ - @mostrajs/rich-text-lexical, its structure in packages/rich-text-lexical/AGENTS.md
.ai/               - specs by module folder, lessons, agent config
.changeset/        - the changesets of every package
.github/           - CI, PR labels and the release workflow
scripts/  tools/   - the PR script, the docs PR comment, the pack check, the lessons check and the release text
```
