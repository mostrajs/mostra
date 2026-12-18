---
"@mostrajs/cms": patch
---

A document form stays usable when a request fails, and a save answers every error it finds at once.

**Behaviour changes - read before upgrading**
- An area's `minRows` and `maxRows` take a whole number from 1, and `minRows` may not be larger than `maxRows`. Any other value stops the CMS at start with an error that names the area. A `minRows: 0` or a `maxRows: 0` never limited anything, so remove it from the config.

**Fixes**
- When the live check of a document fails, a form no longer keeps the errors of the check before, which stopped the save.
- A form stays open when a later read of its document fails, such as the read after a save. The error page replaced it.
- **Unpublish** waits until the changes are saved, as **Publish** does, and says **Save your changes first**. It dropped the changes.
- `POST /admin/cms/collections/:collection/validate` no longer reports a taken unique value in the draft of a published document, as a save takes it. A publish still refuses it.
- In a collection without drafts, a save or a create answers the errors of `serverValidation` and `serverPublishValidation` together. Those of `serverPublishValidation` came only at the next try.
- A text sent in place of an area gets one error, without the message of `minRows`, `maxRows` or `maxDepth`.
