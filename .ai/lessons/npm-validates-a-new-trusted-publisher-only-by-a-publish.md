---
{"title": "npm validates a new trusted publisher only by a publish within two days", "modules": [], "areas": ["tooling"], "topics": ["tooling"]}
---

# npm validates a new trusted publisher only by a publish within two days

npm cannot edit a trusted publisher connection. Its provider, repository and workflow are fixed, so a
change means deleting the connection and creating a new one. A new connection shows **Status: Pending
validation** with "Publish once before <date> to validate this configuration", two days after it was
created. This holds for a package that already has versions, not only for a new one.

It showed when the repository was renamed from `mostrajs/cms` to `mostrajs/mostra` on 2026-12-06. OIDC
now named the new repository, so the old connection no longer matched, and the new one asked for a
publish within two days. The move had no release of its own, so nothing was going to validate it in
time.

Create or replace a trusted publisher right before merging the release PR whose publication validates
it, never ahead of time. Until then, nothing publishes, so a missing or expired connection blocks
nothing.
