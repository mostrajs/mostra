---
{"title": "A translation read drops the fields Medusa's settings hide", "modules": ["cms"], "areas": ["backend"], "topics": ["workflows", "i18n"]}
---

# A translation read drops the fields Medusa's settings hide

Every read of the Translation module runs `filterTranslationFields` (`@medusajs/translation` `dist/utils/filter-translation-fields.js`). `listTranslations`, `listAndCountTranslations` and `retrieveTranslation` all call it, and so does Query on the entity `translation`. It keeps only the fields the entity's `translation_settings` row lists, and it answers `{}` for an entity turned off. The stored `translations` JSON still holds the other values.

`updateTranslations` replaces the whole `translations` JSON. So a write that merges new values into a record it read writes the record back without the hidden values, and a delete removes them. Turning the field on again in **Settings > Translations** brings nothing back. Medusa's own screen loses them the same way, as it sends only the active fields (`@medusajs/dashboard` `translations-edit-form.tsx`). Medusa 2.22.7 offers no read without the filter.

`getInactiveTranslatableFields()` answers, per entity, the `.translatable()` columns its settings leave out, every one of an inactive entity. Before a write updates or deletes a translation record, check its entity there, and refuse the write while it hides a column.
