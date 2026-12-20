---
{"title": "Prettier reads a docs snippet that starts with a brace as a block", "modules": ["cms"], "areas": ["tooling"], "topics": ["tooling"]}
---

# Prettier reads a docs snippet that starts with a brace as a block

A code block of `docs/` that holds an object alone, such as `{ document, latest_version }`, is a
statement to Prettier: a block, not an object. With the repository's `semi: false`, Prettier formats
it as `{ ;(document, latest_version) }`, a sequence expression, and exits 0. A JSX element alone gets a
`;` in front of it the same way: `;<Link to={...}>`.

Seen while wrapping the examples of the CMS docs at 70 characters, on Prettier 3, with
`--stdin-filepath block.ts`.

Format a fragment through a wrapper Prettier reads as an expression or a type, such as
`const __x = <snippet>` or `type __X = <snippet>`, and strip the wrapper after. Then search the result
for a line that starts with `;`: each one is a snippet Prettier read as statements.
