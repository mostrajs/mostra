---
"@mostrajs/cms": patch
---

The plugin's table is now `mostra_cms_version` and its module key is `mostra_cms`, so neither can clash with a name in your project.

**Behaviour changes - read before upgrading**
- The table `cms_version` is renamed to `mostra_cms_version`, and every version and draft stays in it. Run `npx medusa db:migrate` in the same deploy as the upgrade: until it runs, the plugin cannot read or save versions. Do not rename the table by hand, because the migration then fails.
- If your own SQL or Query calls read `cms_version`, change the name to `mostra_cms_version`.
- If your code resolves the plugin's module with `container.resolve("cms")`, change the key to `"mostra_cms"`. The generated methods of its service follow the table's name: `listCmsVersions` is now `listMostraCmsVersions`.
- Table names that start with `mostra_` belong to Mostra. Medusa does not start when the model of a collection, the model of a block type, or the area model has such a table. Give that table a name of your own.

**Fixes**
- A module of your own under the key `cms` no longer takes the place of the plugin's module.
