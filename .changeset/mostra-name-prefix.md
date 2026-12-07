---
"@mostrajs/cms": minor
---

**Breaking:** the fields that Mostra itself uses in your models and in the APIs now start with `mostra_`, so they cannot clash with your own.

**Behaviour changes - read before upgrading**
- Add the prefix to these names in your models, config, code and storefront:
  - a collection: `status`, `published_at`, `created_by`, `updated_by` and the relation `areas`
  - a block type: `rank` and the relation `area`, whose column becomes `mostra_area_id`
  - the area model: `name` and `parent_id`
  - the APIs: `block_type`, `allowed`, `has_unpublished_changes`, `published_version`, and `base_version` in a request body
  - the config's table columns: `status` and `published_version`
- Your own fields and Medusa's, such as `id` and `created_at`, keep their names. So do the config key `areas`, the inputs of the workflows, the events and the fields of a version.
- Back up the database, then run `npx medusa db:generate` for your module. **Do not run the generated migration as it is:** it drops `created_by` and `updated_by` with their values. Replace its statements with renames, such as `alter table "content_page" rename column "created_by" to "mostra_created_by";`. Rename the constraints `<table>_status_check` and `<table>_area_id_foreign` and the index `IDX_<table>_area_id` the same way.
- Run `npx medusa db:migrate` in the same deploy. It also updates the stored versions.
- Names that start with `mostra_` belong to Mostra. The plugin refuses a column, a relation or an area of yours that starts with it.

**Features**
- `collectionColumns()`, `blockColumns()` and `areaColumns()` add the plugin's columns to a model. They are optional.
