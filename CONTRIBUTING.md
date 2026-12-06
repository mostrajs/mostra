# Contributing

The packages live in `packages/`, one folder each, in one Yarn workspace. Run `yarn install`, the
validation gate and `yarn changeset` at the root, and a package's own scripts, such as `yarn dev`, in its
folder.

- [SDLC.md](SDLC.md) - how a change goes from an idea to a release: specs, branches, changesets, the
  validation gate and the release steps.
- [CODE_REVIEW.md](CODE_REVIEW.md) - what a review checks and how severe a finding is.
- [AGENTS.md](AGENTS.md) - the rules AI agents follow here, and each package's own in its `AGENTS.md`,
  such as [packages/cms/AGENTS.md](packages/cms/AGENTS.md) with the CMS's public contract.
- [packages/cms/docs/development.md](packages/cms/docs/development.md) - running the CMS linked into a
  Medusa project with `yarn dev` and yalc.
- [packages/cms/docs/tests.md](packages/cms/docs/tests.md) - how the CMS's tests run and where a new one
  goes.
