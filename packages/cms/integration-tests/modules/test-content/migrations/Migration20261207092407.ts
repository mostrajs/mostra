import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207092407 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "test_recipe" drop constraint if exists "test_recipe_status_check";`);

    this.addSql(`alter table if exists "test_callout" drop constraint if exists "test_callout_area_id_foreign";`);

    this.addSql(`alter table if exists "test_step" drop constraint if exists "test_step_area_id_foreign";`);

    this.addSql(`alter table if exists "test_tip" drop constraint if exists "test_tip_area_id_foreign";`);

    this.addSql(`alter table if exists "test_recipe" drop column if exists "created_by", drop column if exists "updated_by";`);

    this.addSql(`alter table if exists "test_recipe" add column if not exists "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', add column if not exists "mostra_created_by" text null, add column if not exists "mostra_updated_by" text null;`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" drop default;`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" type text using ("status"::text);`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" drop not null;`);
    this.addSql(`alter table if exists "test_recipe" rename column "published_at" to "mostra_published_at";`);

    this.addSql(`alter table if exists "test_section" rename column "name" to "mostra_name";`);
    this.addSql(`alter table if exists "test_section" rename column "parent_id" to "mostra_parent_id";`);

    this.addSql(`drop index if exists "IDX_test_callout_area_id";`);

    this.addSql(`alter table if exists "test_callout" rename column "area_id" to "mostra_area_id";`);
    this.addSql(`alter table if exists "test_callout" rename column "rank" to "mostra_rank";`);
    this.addSql(`alter table if exists "test_callout" add constraint "test_callout_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_callout_mostra_area_id" ON "test_callout" ("mostra_area_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_settings" drop column if exists "created_by", drop column if exists "updated_by";`);

    this.addSql(`alter table if exists "test_settings" add column if not exists "mostra_created_by" text null, add column if not exists "mostra_updated_by" text null;`);
    this.addSql(`alter table if exists "test_settings" rename column "status" to "mostra_status";`);
    this.addSql(`alter table if exists "test_settings" rename column "published_at" to "mostra_published_at";`);

    this.addSql(`alter table if exists "test_settings_link" drop column if exists "created_by", drop column if exists "updated_by";`);

    this.addSql(`alter table if exists "test_settings_link" add column if not exists "mostra_created_by" text null, add column if not exists "mostra_updated_by" text null;`);
    this.addSql(`alter table if exists "test_settings_link" rename column "status" to "mostra_status";`);
    this.addSql(`alter table if exists "test_settings_link" rename column "published_at" to "mostra_published_at";`);

    this.addSql(`drop index if exists "IDX_test_step_area_id";`);

    this.addSql(`alter table if exists "test_step" rename column "area_id" to "mostra_area_id";`);
    this.addSql(`alter table if exists "test_step" rename column "rank" to "mostra_rank";`);
    this.addSql(`alter table if exists "test_step" add constraint "test_step_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_step_mostra_area_id" ON "test_step" ("mostra_area_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_tag" drop column if exists "created_by", drop column if exists "updated_by";`);

    this.addSql(`alter table if exists "test_tag" add column if not exists "mostra_created_by" text null, add column if not exists "mostra_updated_by" text null;`);
    this.addSql(`alter table if exists "test_tag" rename column "status" to "mostra_status";`);
    this.addSql(`alter table if exists "test_tag" rename column "published_at" to "mostra_published_at";`);

    this.addSql(`drop index if exists "IDX_test_tip_area_id";`);

    this.addSql(`alter table if exists "test_tip" add column if not exists "block_type" text null;`);
    this.addSql(`alter table if exists "test_tip" rename column "area_id" to "mostra_area_id";`);
    this.addSql(`alter table if exists "test_tip" rename column "rank" to "mostra_rank";`);
    this.addSql(`alter table if exists "test_tip" add constraint "test_tip_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_tip_mostra_area_id" ON "test_tip" ("mostra_area_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "test_callout" drop constraint if exists "test_callout_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_step" drop constraint if exists "test_step_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_tip" drop constraint if exists "test_tip_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_recipe" drop column if exists "mostra_status", drop column if exists "mostra_created_by", drop column if exists "mostra_updated_by";`);

    this.addSql(`alter table if exists "test_recipe" add column if not exists "created_by" text null, add column if not exists "updated_by" text null;`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" type text using ("status"::text);`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" set default 'draft';`);
    this.addSql(`alter table if exists "test_recipe" alter column "status" set not null;`);
    this.addSql(`alter table if exists "test_recipe" add constraint "test_recipe_status_check" check("status" in ('draft', 'published'));`);
    this.addSql(`alter table if exists "test_recipe" rename column "mostra_published_at" to "published_at";`);

    this.addSql(`alter table if exists "test_section" rename column "mostra_name" to "name";`);
    this.addSql(`alter table if exists "test_section" rename column "mostra_parent_id" to "parent_id";`);

    this.addSql(`drop index if exists "IDX_test_callout_mostra_area_id";`);

    this.addSql(`alter table if exists "test_callout" rename column "mostra_area_id" to "area_id";`);
    this.addSql(`alter table if exists "test_callout" rename column "mostra_rank" to "rank";`);
    this.addSql(`alter table if exists "test_callout" add constraint "test_callout_area_id_foreign" foreign key ("area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_callout_area_id" ON "test_callout" ("area_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_settings" drop column if exists "mostra_created_by", drop column if exists "mostra_updated_by";`);

    this.addSql(`alter table if exists "test_settings" add column if not exists "created_by" text null, add column if not exists "updated_by" text null;`);
    this.addSql(`alter table if exists "test_settings" rename column "mostra_status" to "status";`);
    this.addSql(`alter table if exists "test_settings" rename column "mostra_published_at" to "published_at";`);

    this.addSql(`alter table if exists "test_settings_link" drop column if exists "mostra_created_by", drop column if exists "mostra_updated_by";`);

    this.addSql(`alter table if exists "test_settings_link" add column if not exists "created_by" text null, add column if not exists "updated_by" text null;`);
    this.addSql(`alter table if exists "test_settings_link" rename column "mostra_status" to "status";`);
    this.addSql(`alter table if exists "test_settings_link" rename column "mostra_published_at" to "published_at";`);

    this.addSql(`drop index if exists "IDX_test_step_mostra_area_id";`);

    this.addSql(`alter table if exists "test_step" rename column "mostra_area_id" to "area_id";`);
    this.addSql(`alter table if exists "test_step" rename column "mostra_rank" to "rank";`);
    this.addSql(`alter table if exists "test_step" add constraint "test_step_area_id_foreign" foreign key ("area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_step_area_id" ON "test_step" ("area_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_tag" drop column if exists "mostra_created_by", drop column if exists "mostra_updated_by";`);

    this.addSql(`alter table if exists "test_tag" add column if not exists "created_by" text null, add column if not exists "updated_by" text null;`);
    this.addSql(`alter table if exists "test_tag" rename column "mostra_status" to "status";`);
    this.addSql(`alter table if exists "test_tag" rename column "mostra_published_at" to "published_at";`);

    this.addSql(`drop index if exists "IDX_test_tip_mostra_area_id";`);
    this.addSql(`alter table if exists "test_tip" drop column if exists "block_type";`);

    this.addSql(`alter table if exists "test_tip" rename column "mostra_area_id" to "area_id";`);
    this.addSql(`alter table if exists "test_tip" rename column "mostra_rank" to "rank";`);
    this.addSql(`alter table if exists "test_tip" add constraint "test_tip_area_id_foreign" foreign key ("area_id") references "test_section" ("id") on update cascade on delete cascade;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_tip_area_id" ON "test_tip" ("area_id") WHERE deleted_at IS NULL;`);
  }

}
