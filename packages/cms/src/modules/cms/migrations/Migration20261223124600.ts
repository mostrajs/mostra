import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261223124600 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "mostra_cms_version" add column if not exists "draft_fields" text[] not null default '{}';`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "mostra_cms_version" drop column if exists "draft_fields";`);
  }

}
