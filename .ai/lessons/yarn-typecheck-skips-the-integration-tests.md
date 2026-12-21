---
{"title": "yarn typecheck skips the integration tests", "modules": [], "areas": ["tooling", "testing"], "topics": ["testing", "typescript"]}
---

# yarn typecheck skips the integration tests

`packages/cms/tsconfig.json` excludes `integration-tests` and `medusa-config.ts`, and Jest runs the HTTP
tests through SWC, which strips the types without checking them. So `yarn typecheck` passes when an HTTP
test, a browser scenario or the test app's config names a model, a service method or a field that no longer
exists. Such a mistake shows only when the test runs, as a failed expectation or an `undefined` call.

A rename in the test models showed it: a block field left under its old name passed the gate and failed only
in `yarn test:integration:http`.

After a change to the test models or to any file under `integration-tests/`, run the tests that read it.
The gate proves nothing about these files.
