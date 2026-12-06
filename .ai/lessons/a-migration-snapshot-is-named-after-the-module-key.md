---
{"title": "A migration snapshot is named after the module key", "modules": [], "areas": ["backend"], "topics": ["dml", "migrations"]}
---

# A migration snapshot is named after the module key

`plugin:db:generate` compares the models with a snapshot file, and it builds the file's name from the module
key: `.snapshot-medusa-<key in kebab case>.json` (`@medusajs/utils` 2.22.7
`dist/modules-sdk/mikro-orm-cli-config-builder.js`). When the key changes and the file keeps its name, the
generator finds no snapshot. It then writes a migration that creates every table of the module again.

Seen when the CMS's key changed from `cms` to `mostra_cms`. With the old file name, the generator wrote
`create table "mostra_cms_version"` for a table that already existed. With the renamed file, it found no
changes. The migrations that a database already ran are not affected, because `mikro_orm_migrations` stores
them by file name, without the key.

When you change a plugin module's key, rename its snapshot in the same change. Then run the generator on a
copy of the module, and check that it creates no migration.
