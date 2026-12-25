/**
 * The start of every name of Mostra's packages in a project's database and among its fields: a table, as
 * `mostra_cms_version`, a column the plugin writes in a content model, as `mostra_status`, and a key it adds
 * to a document or a block, as `mostra_block_type`. A project's own names cannot take it, so a name a
 * package adds later never meets one of theirs.
 */
export const RESERVED_NAME_PREFIX = "mostra_"
