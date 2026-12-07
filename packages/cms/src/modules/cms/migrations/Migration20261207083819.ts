import { Migration } from "@medusajs/framework/mikro-orm/migrations";

/**
 * Renames the key `block_type` to `mostra_block_type` in every block of the stored versions. Written by
 * hand: the table does not change, so a generated migration would be empty.
 *
 * It replaces the key in the snapshot's text. A quote inside a JSON string is escaped, so a text an editor
 * wrote never matches.
 */
export class Migration20261207083819 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`update "mostra_cms_version" set "snapshot" = replace("snapshot"::text, '"block_type":', '"mostra_block_type":')::jsonb where "snapshot"::text like '%"block_type":%';`);
  }

  override async down(): Promise<void> {
    this.addSql(`update "mostra_cms_version" set "snapshot" = replace("snapshot"::text, '"mostra_block_type":', '"block_type":')::jsonb where "snapshot"::text like '%"mostra_block_type":%';`);
  }

}
