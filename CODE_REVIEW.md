# Code review

Review rules for this repository. They apply whether the reviewer is a human or a skill.

Review a file as if you were writing it. Every skill the Skill Router in [AGENTS.md](AGENTS.md) routes the
file to is loaded and followed in full, as far as the review's questions reach:

- Load every reference that covers what the file contains, even when the skill names it for writing new code
  or asks for one or two.
- Run every checklist of the skill on the file, even one the skill gives for the time before writing.

The skills say how code is written. This file adds what no skill checks, and does not repeat their rules.

A review has a scope, which is [what it covers](#what-a-review-covers), and
[questions](#questions-of-a-review), which are what it asks about the scope. The user sets both.

The stack under review: a Medusa v2 plugin in TypeScript, built with `medusa plugin:build`, with Admin
extensions in React. It is tested with Jest, and its Admin also with Playwright, in a browser.

## What a review covers

The user names the scope. The default is the uncommitted changes with the untracked files. When there are
none, it is the whole branch against `develop`.

A scope is one of these:

- **A change**, such as the uncommitted changes, a branch, a commit range or a pull request. The changed
  files get every question of the review. The code around them is checked only for what the change does to
  it: every file that uses what the change altered, and the tests, docs pages and spec that describe the
  changed behavior.
- **The code a spec built**, for a spec, a sub-spec or one of its phases. It is reviewed as a change,
  made of the code the steps wrote, which the steps and their commits name.
- **A domain**, such as rich text. The code that implements it, wherever it lives, gets every question of the
  review, with its tests, docs pages, active spec and lessons. Its spec names the code, and a search finds
  the rest. A file that only uses the domain is checked for how it uses it.
- **Files or a folder.** Only those files.

A review of the spec itself follows `codee-spec-writing` and the stack's spec review skill, not this file.

## Questions of a review

A review asks one or more of these questions about its scope. A full review asks them all.

| Group | Question | Asks | Checked by |
|---|---|---|---|
| Form | `readability` | Does each function's body read from top to bottom? | The Check of `codee-ts-code-conventions`, in its `SKILL.md` |
| Form | `names` | Does each name say what it is? | `codee-ts-code-conventions`, "Identifier names" and `references/function-and-file-names.md`, the skills that narrow them, and [Names that mislead](#names-that-mislead) |
| Form | `layout` | Is each file where it belongs? | The Check of `codee-ts-code-conventions`, in `references/code-layout.md`, and the skills that narrow it |
| Form | `reuse` | Is anything written twice, or without a use? | [Reuse and redundancy](#reuse-and-redundancy) |
| Form | `workflows` | Is each workflow composed as Medusa intends? | The Check of `codee-medusa-backend-conventions`, in `references/workflows-and-steps.md` |
| Behavior | `correctness` | Is the result right in every case? | [Correctness](#correctness) |
| Behavior | `contract` | Does the change break anyone who uses the code? | The first of the [Review priorities](#review-priorities) |
| Behavior | `packages` | Do the packages fit together through their exports and dependencies? | [Exports and dependencies](#exports-and-dependencies) |
| Behavior | `tests` | Does the code have the tests it owes? | The testing skill and the [Review priorities](#review-priorities) |
| Compliance | `rules` | Does the code follow the rest of the rules, comments and texts included? | [The repository's rules](#the-repositorys-rules), [Repo-specific checks](#repo-specific-checks), and every other rule of the skills the files are routed to |
| Compliance | `spec` | Does the code do what its spec says? | [Reviewing against a spec](#reviewing-against-a-spec) |
| Compliance | `docs` | Do the docs say what the code does? | The `README.md` and the pages of `docs/` in scope, compared with the code they describe, and the skills they are routed to |

- **The user picks the questions,** by a question, a group or words of their own, such as "only file names".
  Say in the report which questions the words were taken for.
- **A request that names none gets a question back:** a full review, or which groups. A request for a
  "full" or a "thorough" review is a full one. So is a review that the agent starts itself, such as the one
  before a commit, and one where nobody can answer.
- **A check is run in full.** A question with a check in a skill runs it on every file or function in scope,
  and each "no" is a finding.
- **A review of some questions** still reads every file in scope in full. It loads the skills and the
  references its questions need, and reports what they find. A blocker seen on the way is reported too,
  apart from the rest.
- **A review of `packages` alone** is the exception. It reads each `package.json`, the entry files that its `exports` name, and the places that import from another package.
- **Only the question `docs` reads the docs.** A review without it leaves out the `README.md` and the pages of `docs/`, and its report says so.
- **Only a full review says that a change is ready to merge.**

## Covering every file

A review reads what people write: source code, tests, configuration and docs. It does not read compiled code or other build output, such as `dist`, `.medusa` and `.output`.

List the files in scope before you read the first one, each with the skills it is routed to. Then read each
file in full, not only its changed lines. A generated file, such as a lock file, is checked only for whether
the change explains it.

When the scope is a whole package or covers several of its parts, split it by "Project Structure" in the package's `AGENTS.md`: one folder listed there is one part. Join small folders into one part, and split a large one by its own subfolders. When the review asks `docs`, the `README.md` and the pages of `docs/` are a part of their own, as their reviewer also reads the code they describe. Any other file outside the listed folders, such as `package.json`, joins one of the code parts. Give each part to a subagent, at most two at a time. The main session then reads no whole files or diffs and loads no skills for them, as they would fill its context before the review ends.

- **A subagent gets** this file, the root `AGENTS.md` and the one closest to its files, the list of its files, and their skills. It may search the whole repository, and it changes nothing.
- **A subagent returns** its findings without quoted code, the list of the files it read in full, and what it did not check. When it cannot read its whole part with care, it stops and returns the files it did not read.
- **After each part,** the main session compares the files read with the list of the part, and gives the missing ones to a new subagent. It confirms every finding in the code, reading only the lines it needs, and adds the confirmed ones to the [note](#keeping-the-findings).
- **After the last part,** the main session checks what no subagent could see alone: code repeated in two parts, and the question `packages`.

## Correctness

Code that follows every skill can still give a wrong result. Follow each behavior in scope from what a user
or a caller does to what is stored and shown, and try these cases:

- **An empty value.** `null`, `undefined`, an empty text, an empty list, `false`, and `0`.
- **A failure halfway.** A request, a step or a write fails. Check what is already saved, what the user sees,
  and whether they can try again.
- **Old data.** A screen or a cache shows a value that has changed since it was read, and a save writes the
  old value back.
- **Two at once.** Two people edit the same thing, or the same request runs twice.
- **Every variant.** Each option on and off, and each kind of thing the code accepts.
- **What was there before.** Data stored and callers written before the change.

A finding names the actions that lead to the wrong result. It says whether you reproduced it or found it by
reading the code.

## Moved code

When code in scope moved to another package or folder, compare it with the state before the move, which the history of its files shows. A file that moved without changes is read in full too, as what it relies on may have changed. Each of these is a finding:

- A part of the code stayed in the old place, or is in both places.
- A translation, a style, a registration or a React context the code needs did not move with it.
- A test of the code stayed behind or was lost.
- A comment, a docs page or a name describes the old place.
- The code behaves differently than before the move, and no spec or changeset says so.

## Exports and dependencies

For the question `packages`, each of these is a finding:

- An import from another package does not go through an entry in its `exports`.
- Two packages export the same thing.
- An export has no use. When it is part of the public contract, [Reuse and redundancy](#reuse-and-redundancy) says who decides.
- The `dependencies` and `peerDependencies` do not match the imports, or break "Dependencies" in [AGENTS.md](AGENTS.md).
- An entry for the storefront brings in Medusa's backend or code of the Admin.

## The repository's rules

- Check the scope against every rule that applies to it in the root [AGENTS.md](AGENTS.md), in the
  `AGENTS.md` closest to each file, and in [SDLC.md](SDLC.md). This includes what a branch may change.
- Find the lessons that match the scope through the catalog in `.ai/lessons.md`, and read them. Code that
  repeats a failure a lesson describes is a finding.

## Reviewing against a spec

Specs live under `.ai/specs/`. The spec of the code is the one whose steps name its files, or the one its
commits or branch name. When the code has a spec, the review checks the code twice and reports each
check apart. The question `spec` is the first check, and the other questions are the second.

- **Against the spec.** For each step and acceptance criterion: whether the code does it, deviates from
  it or leaves it out, and what the code does that the spec does not ask for. A deviation the spec
  records as a decision is not a finding. A statement the spec makes about a package or the codebase is
  checked like code: a false one is a finding, and so is the code built on it.
- **Against the skills**, as if there were no spec. When the code follows the spec and a skill says
  otherwise, the finding is against the spec, and the user decides which one changes.

Code without a spec gets the second check only.

## Review priorities

Read the code in this order. A finding high on the list outranks a finding lower down when review time is
short.

1. **Data and contract safety.** The config types, API shapes, workflow inputs and outputs, and exported
   functions are the plugin's public contract. A breaking change must be deliberate and stated.
2. **Correctness.** The code gives the right result in every case of [Correctness](#correctness).
3. **Genericity.** Nothing names a collection, block or model of a project.
4. **Test coverage at the right altitude.** Per `codee-medusa-testing`: every new step, workflow, API route
   and exported util owes the test named in its altitude table, or an explicit reason why not. A test that
   passes while the behavior it names is broken is a finding.
5. **Reuse.** Nothing is written twice or left without a use, per
   [Reuse and redundancy](#reuse-and-redundancy).
6. **Convention compliance.** TypeScript and Medusa conventions, Admin form structure, UI copy.
7. **Clarity.** Bodies that read from top to bottom, naming that states what a value represents, and JSDoc where
   the conventions require it.

## Repo-specific checks

- **File layout by role.** For the question `layout`, every file in scope passes the Check of
  `codee-ts-code-conventions`, in `references/code-layout.md`, one file at a time, with the questions
  `codee-medusa-admin-dashboard` and `codee-medusa-backend-conventions` add for their folders. A domain
  review runs it on every file of the domain, and a reviewer it delegates to loads `code-layout.md`.
- **Cache write without `clear({ key })` - blocker.** Also a blocker: a test cache mock that overwrites a
  live key. Background: [clear-a-cache-key-before-rewriting-it](.ai/lessons/clear-a-cache-key-before-rewriting-it.md).
- **A migration file in the diff - blocker.** There are two exceptions. The first is the test module's
  `integration-tests/modules/test-content/migrations/`, generated by the user with `yarn test:db:generate`
  and committed with its `.snapshot-test-content.json`. The second is a plugin module's
  `src/modules/*/migrations/`, generated by the user with `medusa plugin:db:generate` and committed with its
  `.snapshot-*.json`.
- **A cycle of cascades in a test model or a documented example - blocker.** Background:
  [a-cycle-of-cascades-makes-every-soft-delete-throw](.ai/lessons/a-cycle-of-cascades-makes-every-soft-delete-throw.md).
- **A generated `restore` called directly - blocker.** Compensation restores through `restoreRows`.
  Background: [a-cascading-restore-brings-back-rows-deleted-earlier](.ai/lessons/a-cascading-restore-brings-back-rows-deleted-earlier.md).
- **A public store field outside an allowed list - blocker.** A store read returns only what the registry
  and `allowedFields` permit.
- **Metadata updates.** Medusa merges `metadata`, so removing a key means sending `""`, and an inverse write
  must do the same.
- **A claim about an outside package** in a comment, JSDoc, docs page, lesson or changeset is checked in
  `node_modules`. A false claim is a finding, and so is the code that relies on it.
- **Secrets.** No tokens, `.env` content, or credentials in code, tests, fixtures, comments, or commit
  messages.

## Reuse and redundancy

Check every function, type and file in scope, and search the whole package for each, not only the diff.
Each of these is a finding:

- **A second copy.** Search by what the code does, not by its name. A check written by hand counts as a copy
  when a helper already does it. Compare the copies: a case that one of them misses is a bug.
- **A repeated sequence.** The same steps are in three or more places. When they should stay, the report
  says why.
- **Code without a use.** Only its own test uses an export, nobody sets an option, or a wrapper adds nothing.
  When the code is part of the public contract, a project outside the repository may use it, so the user
  decides whether it stays.

## Names that mislead

For the question `names`, each of these is a finding: the verb is not in the table of
`codee-ts-code-conventions`, the name does not say what the function returns or the value contains, or two
names in one domain are easily mistaken for each other.

## The validation gate in review

A full review of a change or of the code a spec built is not complete until the gate in [SDLC.md](SDLC.md)
has been run and its result reported. A review of a domain, files or a folder does not run it, nor does a
review of some questions. A reviewer must not accept a claim that integration tests passed unless the report
says they were run manually.

## Severity

| Severity    | Meaning                                                                                                                                                                            | Effect                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Blocker** | Data loss, a silent-failure trap from the list above, a contract break, a security defect, or a contradiction of an active spec                                                    | Request changes.                                              |
| **Major**   | A defect a user or a caller can reach, a copy whose difference from the other one is a bug, a missing test the altitude table requires, or a convention breach that will propagate | Request changes, unless the author states why it is deferred. |
| **Minor**   | A copy that still behaves the same, a repeated sequence, code without a use, naming, a body or a workflow that fails its Check, comment density                                      | Note it. It does not hold the commit.                         |

When signals conflict, pick the higher severity and say why. A defect in code the change did not touch
is reported apart, as pre-existing.

## Keeping the findings

A review keeps its findings in `.ai/notes/reviews/<branch>/<branch>.md`, so the next session knows
them. `<branch>` is the reviewed branch without its type: `feat/rich-text` gives
`reviews/rich-text/rich-text.md`. For a review of a domain, files or a folder, the name is that of the domain
or the folder: `packages/admin-ui` gives `reviews/admin-ui/admin-ui.md`. A request for a review is also the order to write this note.

- **Read the note first**, when it exists. Do not report a rejected finding again.
- **Update the note last,** and after each part when the review is split. It has only:
  - the confirmed findings, each with its file, its failure scenario, the direction of the fix, and its
    status: `open`, `fixed`, or `rejected` with the reason
  - the user's decisions
  - the questions asked of each scope, with the commit they were asked at
  - what the review did not check
- **A session that fixes a finding** reads the note before the fix and updates the status after it.
- **Delete the note when no finding is open.** First move what stays true, such as the reason for a
  rejection, to `.ai/lessons/` or the spec. A review changes no file but the note, so it proposes the move
  in its report and leaves the note until the move is done.

## Reporting a review

Keep the report short enough to read in a minute. The details are in the note. It has:

1. **The verdict:** the questions asked, and the number of open blockers and majors. A full review adds whether
   the scope is ready to merge and the result of the gate.
2. **The new findings:** one sentence for each blocker and major, saying what goes wrong for a user or a
   caller. For the minor ones, only their number. A review of some questions lists the minor ones too, one line
   for each file.
3. **What was not checked:** the questions not asked, and files, skills and tests, each with the reason. Leave
   out what was checked.

Add a table or a list of what was checked only when the user asks for it. A finding without a concrete
failure path is a question, not a finding.

For a finding of `reuse`, the failure path is the list of the places that repeat the code, or the search
that found no use. For `names`, it is what a reader takes the name for. For `readability`, it is the line and
what a reader has to work out there.
