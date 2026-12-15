---
{"title": "Vite reloads the Admin when it finds a new package", "modules": [], "areas": ["tooling", "testing", "admin"], "topics": ["testing", "tooling"]}
---

# Vite reloads the Admin when it finds a new package

In development, Vite prepares the packages the Admin imports and keeps them in a cache. Medusa names the packages
of the dashboard. The packages of a part that loads lazily, such as Lexical in the rich text editor, are found only
when a page first opens that part. Vite then prepares them again and reloads the page.

A browser test that runs at that moment loses what it did. On 2026-12-15 a test opened a block, filled its heading and
clicked **Save**, and then waited 90 seconds for a request. The page had been reloaded, so the block was closed
and **Save** was disabled. The trace showed two loads of the page and `504 (Outdated Optimize Dep)` for
`@lexical/list`. The cache hides the problem: the next run passes, and the failure comes back on a fresh clone or after
a change of a dependency.

Give Vite the source of the whole Admin as `optimizeDeps.entries`, so it finds every package when it starts. The
Admin tests do it in `packages/cms/integration-tests/admin/app/build-vite-config.ts`. When a browser test loses its
input, look for a second load of the page in its trace before looking for a bug in the form.
