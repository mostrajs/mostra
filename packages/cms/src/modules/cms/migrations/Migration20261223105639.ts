import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223105639 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`drop index if exists "IDX_mostra_cms_version_latest";`);
    this.addSql(`drop index if exists "IDX_mostra_cms_version_number";`);

    this.addSql(`alter table if exists "mostra_cms_version" add column if not exists "locale" text null;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_latest_base" ON "mostra_cms_version" ("collection", "document_id") WHERE latest IS TRUE AND locale IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_latest_locale" ON "mostra_cms_version" ("collection", "document_id", "locale") WHERE latest IS TRUE AND locale IS NOT NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_number_base" ON "mostra_cms_version" ("collection", "document_id", "version") WHERE locale IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_number_locale" ON "mostra_cms_version" ("collection", "document_id", "locale", "version") WHERE locale IS NOT NULL AND deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_mostra_cms_version_latest_base";`);
    this.addSql(`drop index if exists "IDX_mostra_cms_version_latest_locale";`);
    this.addSql(`drop index if exists "IDX_mostra_cms_version_number_base";`);
    this.addSql(`drop index if exists "IDX_mostra_cms_version_number_locale";`);
    this.addSql(`alter table if exists "mostra_cms_version" drop column if exists "locale";`);

    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_latest" ON "mostra_cms_version" ("collection", "document_id") WHERE latest = true AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mostra_cms_version_number" ON "mostra_cms_version" ("collection", "document_id", "version") WHERE deleted_at IS NULL;`);
  }

}
