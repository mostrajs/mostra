# Code review

Review rules for this repository. They apply whether the reviewer is a human or a skill.

Review a file as if you were writing it. Every skill the Skill Router in [AGENTS.md](AGENTS.md) routes the
file to is loaded and followed in full:

- Load every reference that covers what the file contains, even when the skill names it for writing new code
  or asks for one or two.
- Run every checklist of the skill on the file, even one the skill gives for the time before writing.

The skills say how code is written. This file adds what no skill checks, and does not repeat their rules.

Every review is a full one, whatever words ask for it. Only the user makes it smaller, by naming a smaller
scope or a section to leave out.

The stack under review: a Medusa v2 plugin in TypeScript, built with `medusa plugin:build`, with Admin
extensions in React. It is tested with Jest, and its Admin also with Playwright, in a browser.

## What a review covers

The user names the scope. The default is the uncommitted changes with the untracked files. When there are
none, it is the whole branch against `develop`.

A scope is one of these:

- **A change**, such as the uncommitted changes, a branch, a commit range or a pull request. The changed
  files get the full review. The code around them is checked only for what the change does to it: every
  file that uses what the change altered, and the tests, docs pages and spec that describe the changed
  behavior.
- **The code a spec built**, for a spec, a sub-spec or one of its phases. It is reviewed as a change,
  made of the code the steps wrote, which the steps and their commits name.
- **A domain**, such as rich text. The code that implements it, wherever it lives, gets the full review,
  with its tests, docs pages, active spec and lessons. Its spec names the code, and a search finds the
  rest. A file that only uses the domain is checked for how it uses it.
- **Files or a folder.** Only those files.

A review of the spec itself follows `codee-spec-writing` and the stack's spec review skill, not this file.

## Covering every file

List the files in scope before you read the first one, each with the skills it is routed to. Then read each
file in full, not only its changed lines. A generated file, such as a lock file, is checked only for whether
the change explains it.

When the scope is too large for one pass, split it by domain. A reviewer who gets a part gets this file, the
list of the files in the part, and their skills. Check every finding of that reviewer in the code before you
report it.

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

## The repository's rules

- Check the scope against every rule that applies to it in the root [AGENTS.md](AGENTS.md), in the
  `AGENTS.md` closest to each file, and in [SDLC.md](SDLC.md). This includes what a branch may change.
- Find the lessons that match the scope through the catalog in `.ai/lessons.md`, and read them. Code that
  repeats a failure a lesson describes is a finding.

## Reviewing against a spec

Specs live under `.ai/specs/`. The spec of the code is the one whose steps name its files, or the one its
commits or branch name. When the code has a spec, the review checks the code twice and reports each
check apart. The user may ask for one of them only.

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
7. **Clarity.** Naming that states what a value represents; JSDoc where the conventions require it.

## Repo-specific checks

- **File layout by role.** Every file in scope passes the Layout check of `codee-ts-code-conventions`,
  `references/code-layout.md`, one file at a time, with the questions `codee-medusa-admin-dashboard`
  and `codee-medusa-backend-conventions` add for their folders. A domain review runs it on every file
  of the domain, and a reviewer it delegates to loads `code-layout.md`. Each "no" is a finding.
- **Cache write without `clear({ key })` - blocker.** Also a blocker: a test cache mock that overwrites a
  live key. Background: [clear-a-cache-key-before-rewriting-it](.ai/lessons/clear-a-cache-key-before-rewriting-it.md).
- **A migration file in the diff - blocker.** The one exception is the test module's
  `integration-tests/modules/test-content/migrations/`, generated by the user with `yarn test:db:generate`
  and committed with its `.snapshot-test-content.json`.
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
- **A name that misleads.** The verb is not in the table of `codee-ts-code-conventions`, the name does not
  say what the function returns, or two names in one domain are easily mistaken for each other.

## The validation gate in review

A review of a change or of the code a spec built is not complete until the gate in [SDLC.md](SDLC.md) has been run and its
result reported. A review of a domain, files or a folder does not run it. A reviewer must not accept a claim that integration tests passed unless the report says they were
run manually.

## Severity

| Severity    | Meaning                                                                                                                                                                            | Effect                                                        |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| **Blocker** | Data loss, a silent-failure trap from the list above, a contract break, a security defect, or a contradiction of an active spec                                                    | Request changes.                                              |
| **Major**   | A defect a user or a caller can reach, a copy whose difference from the other one is a bug, a missing test the altitude table requires, or a convention breach that will propagate | Request changes, unless the author states why it is deferred. |
| **Minor**   | A copy that still behaves the same, a repeated sequence, code without a use, naming, comment density, small clarity wins                                                           | Note it. It does not hold the commit.                         |

When signals conflict, pick the higher severity and say why. A defect in code the change did not touch
is reported apart, as pre-existing.

## Keeping the findings

A review keeps its findings in `.ai/notes/review-<branch>/review-<branch>.md`, so the next session knows
them. `<branch>` is the reviewed branch without its type: `feat/rich-text` gives `review-rich-text`. A
request for a review is also the order to write this note.

- **Read the note first**, when it exists. Do not report a rejected finding again.
- **Update the note last.** It has only:
  - the confirmed findings, each with its file, its failure scenario, the direction of the fix, and its
    status: `open`, `fixed`, or `rejected` with the reason
  - the user's decisions
  - what the review did not check
- **A session that fixes a finding** reads the note before the fix and updates the status after it.
- **Delete the note when no finding is open.** First move what stays true, such as the reason for a
  rejection, to `.ai/lessons/` or the spec. A review changes no file but the note, so it proposes the move
  in its report and leaves the note until the move is done.

## Reporting a review

Keep the report short enough to read in a minute. The details are in the note. It has:

1. **The verdict:** whether the scope is ready to merge, the number of open blockers and majors, and the
   result of the gate.
2. **The new findings:** one sentence for each blocker and major, saying what goes wrong for a user or a
   caller. For the minor ones, only their number.
3. **What was not checked:** files, sections of this file, skills and tests, each with the reason. Leave
   out what was checked.

Add a table or a list of what was checked only when the user asks for it. A finding without a concrete
failure path is a question, not a finding.

For a finding of "Reuse and redundancy", the failure path is the list of the places that repeat the code, the
search that found no use, or what a reader takes the name for.
