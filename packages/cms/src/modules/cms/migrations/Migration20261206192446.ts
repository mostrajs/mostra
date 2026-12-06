import { Migration } from "@medusajs/framework/mikro-orm/migrations";

/**
 * Renames `cms_version` to `mostra_cms_version`, with its indexes and constraints. Written by hand:
 * a generated migration would create a new table and drop the old one with every version and draft in it.
 */
export class Migration20261206192446 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "cms_version" rename to "mostra_cms_version";`);
    this.addSql(`alter table "mostra_cms_version" rename constraint "cms_version_pkey" to "mostra_cms_version_pkey";`);
    this.addSql(`alter table "mostra_cms_version" rename constraint "cms_version_status_check" to "mostra_cms_version_status_check";`);
    this.addSql(`alter index "IDX_cms_version_deleted_at" rename to "IDX_mostra_cms_version_deleted_at";`);
    this.addSql(`alter index "IDX_cms_version_document" rename to "IDX_mostra_cms_version_document";`);
    this.addSql(`alter index "IDX_cms_version_latest" rename to "IDX_mostra_cms_version_latest";`);
    this.addSql(`alter index "IDX_cms_version_number" rename to "IDX_mostra_cms_version_number";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter index "IDX_mostra_cms_version_number" rename to "IDX_cms_version_number";`);
    this.addSql(`alter index "IDX_mostra_cms_version_latest" rename to "IDX_cms_version_latest";`);
    this.addSql(`alter index "IDX_mostra_cms_version_document" rename to "IDX_cms_version_document";`);
    this.addSql(`alter index "IDX_mostra_cms_version_deleted_at" rename to "IDX_cms_version_deleted_at";`);
    this.addSql(`alter table "mostra_cms_version" rename constraint "mostra_cms_version_status_check" to "cms_version_status_check";`);
    this.addSql(`alter table "mostra_cms_version" rename constraint "mostra_cms_version_pkey" to "cms_version_pkey";`);
    this.addSql(`alter table "mostra_cms_version" rename to "cms_version";`);
  }

}
