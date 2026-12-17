import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261214202654 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "test_section" drop constraint if exists "test_section_faq_id_name_unique";`);
    this.addSql(`create table if not exists "test_faq" ("id" text not null, "title" text not null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_faq_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_faq_deleted_at" ON "test_faq" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_section" drop constraint if exists CHK_owner;`);

    this.addSql(`alter table if exists "test_section" add column if not exists "faq_id" text null;`);
    this.addSql(`alter table if exists "test_section" add constraint "test_section_faq_id_foreign" foreign key ("faq_id") references "test_faq" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_section_faq_id" ON "test_section" ("faq_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_section_faq_id_name_unique" ON "test_section" ("faq_id", "mostra_name") WHERE faq_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`alter table if exists "test_section" add constraint CHK_owner check(num_nonnulls(recipe_id, faq_id) = 1);`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "test_section" drop constraint if exists "test_section_faq_id_foreign";`);

    this.addSql(`drop table if exists "test_faq" cascade;`);

    this.addSql(`drop index if exists "IDX_test_section_faq_id";`);
    this.addSql(`drop index if exists "IDX_test_section_faq_id_name_unique";`);
    this.addSql(`alter table if exists "test_section" drop constraint if exists CHK_owner;`);
    this.addSql(`alter table if exists "test_section" drop column if exists "faq_id";`);

    this.addSql(`alter table if exists "test_section" add constraint CHK_owner check(num_nonnulls(recipe_id) = 1);`);
  }

}
