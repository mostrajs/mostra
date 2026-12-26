## What

<!-- What changes, in a sentence or two. -->

## Why

<!-- The problem or the need behind it; link the issue, if there is one. -->

## How

<!-- The approach, and anything a reviewer should look at first. -->

## Testing

<!-- What was run, and what was checked by hand. -->

## Checklist

- [ ] A changeset is added (`yarn changeset`), or the PR says why it needs none
- [ ] The docs of a feature or a fix are in a PR from `docs/feat-<name>` or `docs/fix-<name>`, merged after its release (SDLC.md, "Docs"), or the PR says why it needs none
- [ ] The agent skills in mostrajs/skills match the change, or the PR says why they need none (packages/cms/AGENTS.md, "Plugin Contract")
- [ ] The gate passes: `yarn build`, `yarn lint`, `yarn typecheck`, `yarn typecheck:admin`, `yarn format:check`, `yarn test:unit`
