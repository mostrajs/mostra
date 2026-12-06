---
{"title": "A trusted publisher publishes directly only with npm publish allowed", "modules": [], "areas": ["tooling"], "topics": ["tooling"]}
---

# A trusted publisher publishes directly only with npm publish allowed

An npm trusted publisher has **Allowed actions**. `npm stage publish` is always allowed. `npm publish` and `npm dist-tag` are two checkboxes, and the form marks **Allow `npm publish`** as "Not recommended". Without it, the job's OIDC token can only stage a version, which a maintainer then approves on npm with 2FA.

Changesets publishes a Yarn project with `yarn npm publish`, which is a direct publish. With a connection that only stages, the publish job of `release.yml` fails:

```
@mostrajs/cms@0.2.3
└ YN0035: OIDC permission denied for this action
  Response Code: 403 (Forbidden)
```

It showed in the first release after the repository was renamed to `mostrajs/mostra` (`0.2.3`, 2026-12-06). The new connection named `mostrajs/mostra` and `release.yml`, and npm showed it as **Status: Valid**, yet the job failed. Nothing was published, and no tag or GitHub release was created, as `changeset publish` tags only what it publishes. Once **Allow `npm publish`** was checked, a re-run of the failed job published the version, tagged it and created its release. The registry listed the version a few minutes after the job reported it published.

When you create or replace the trusted publisher of a package that `release.yml` releases, check **Allow `npm publish`**. Leave **Allow `npm dist-tag`** unchecked: `changeset publish` sets `latest` in the publish itself. A 403 "OIDC permission denied" from a connection whose repository and workflow match points at this checkbox.
