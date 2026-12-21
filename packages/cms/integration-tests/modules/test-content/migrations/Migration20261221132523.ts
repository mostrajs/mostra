import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261221132523 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_parent_id_name_unique";`);
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_product_settings_id_name_unique";`);
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_product_page_id_name_unique";`);
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_page_id_name_unique";`);
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_footer_id_name_unique";`);
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_post_id_name_unique";`);
    this.addSql(`alter table if exists "test_post_tag" drop constraint if exists "test_post_tag_slug_unique";`);
    this.addSql(`alter table if exists "test_post" drop constraint if exists "test_post_slug_unique";`);
    this.addSql(`alter table if exists "test_page" drop constraint if exists "test_page_slug_unique";`);
    this.addSql(`create table if not exists "test_footer" ("id" text not null, "title" text not null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_footer_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_footer_deleted_at" ON "test_footer" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_menu_link" ("id" text not null, "label" text null, "url" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_menu_link_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_menu_link_deleted_at" ON "test_menu_link" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_page" ("id" text not null, "title" text null, "slug" text null, "seo_title" text null, "seo_description" text null, "og_image" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_page_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_page_deleted_at" ON "test_page" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_page_slug_unique" ON "test_page" ("slug") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_post_author" ("id" text not null, "name" text null, "role" text null, "bio" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_post_author_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_post_author_deleted_at" ON "test_post_author" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_post" ("id" text not null, "title" text null, "slug" text null, "reading_time" integer null, "featured" boolean not null default false, "published_on" timestamptz null, "layout" text check ("layout" in ('standard', 'wide')) not null default 'standard', "status" text null, "keywords" text[] null, "cover" text null, "gallery" text[] null, "notes" text not null, "body" text null, "excerpt" text null, "product_ids" text[] null, "topic" text null, "audiences" text[] null, "extra" jsonb null, "metadata" jsonb null, "related_post_id" text null, "author_id" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_post_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_post_related_post_id" ON "test_post" ("related_post_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_post_author_id" ON "test_post" ("author_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_post_deleted_at" ON "test_post" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_post_slug_unique" ON "test_post" ("slug") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_post_tag" ("id" text not null, "name" text not null, "slug" text null, "description" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_post_tag_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_post_tag_deleted_at" ON "test_post_tag" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_post_tag_slug_unique" ON "test_post_tag" ("slug") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_post_test_post_tags" ("test_post_id" text not null, "test_post_tag_id" text not null, constraint "test_post_test_post_tags_pkey" primary key ("test_post_id", "test_post_tag_id"));`);

    this.addSql(`create table if not exists "test_product_page" ("id" text not null, "product_id" text null, "origin" text null, "weight" integer null, "finish" text null, "materials" text[] null, "durability" integer null, "comfort" integer null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_product_page_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_product_page_deleted_at" ON "test_product_page" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_product_settings" ("id" text not null, "shipping_returns" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_product_settings_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_product_settings_deleted_at" ON "test_product_settings" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_area" ("id" text not null, "mostra_name" text not null, "mostra_parent_id" text null, "post_id" text null, "footer_id" text null, "page_id" text null, "product_page_id" text null, "product_settings_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_area_pkey" primary key ("id"), constraint CHK_owner check (num_nonnulls(post_id, footer_id, page_id, product_page_id, product_settings_id) = 1));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_post_id" ON "test_area" ("post_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_footer_id" ON "test_area" ("footer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_page_id" ON "test_area" ("page_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_product_page_id" ON "test_area" ("product_page_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_product_settings_id" ON "test_area" ("product_settings_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_area_deleted_at" ON "test_area" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_post_id_name_unique" ON "test_area" ("post_id", "mostra_name") WHERE post_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_footer_id_name_unique" ON "test_area" ("footer_id", "mostra_name") WHERE footer_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_page_id_name_unique" ON "test_area" ("page_id", "mostra_name") WHERE page_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_product_page_id_name_unique" ON "test_area" ("product_page_id", "mostra_name") WHERE product_page_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_product_settings_id_name_unique" ON "test_area" ("product_settings_id", "mostra_name") WHERE product_settings_id IS NOT NULL AND mostra_parent_id IS NULL AND deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_test_area_parent_id_name_unique" ON "test_area" ("mostra_parent_id", "mostra_name") WHERE mostra_parent_id IS NOT NULL AND deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_image_text" ("id" text not null, "body" text null, "image" text null, "metadata" jsonb null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_image_text_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_image_text_mostra_area_id" ON "test_image_text" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_image_text_deleted_at" ON "test_image_text" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_image_text_area_id_rank" ON "test_image_text" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_hero" ("id" text not null, "title" text null, "subtitle" text null, "image" text null, "cta_label" text null, "cta_href" text null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_hero_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_hero_mostra_area_id" ON "test_hero" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_hero_deleted_at" ON "test_hero" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_hero_area_id_rank" ON "test_hero" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_card_grid" ("id" text not null, "title" text null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_card_grid_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_grid_mostra_area_id" ON "test_card_grid" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_grid_deleted_at" ON "test_card_grid" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_grid_area_id_rank" ON "test_card_grid" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_card" ("id" text not null, "title" text null, "block_type" text null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_card_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_mostra_area_id" ON "test_card" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_deleted_at" ON "test_card" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_card_area_id_rank" ON "test_card" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_accordion_item" ("id" text not null, "title" text null, "body" text null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_accordion_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_accordion_item_mostra_area_id" ON "test_accordion_item" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_accordion_item_deleted_at" ON "test_accordion_item" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_accordion_item_area_id_rank" ON "test_accordion_item" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_site_settings" ("id" text not null, "title" text null, "announcement" text null, "featured_post_id" text null, "mostra_status" text check ("mostra_status" in ('draft', 'published')) not null default 'draft', "mostra_published_at" timestamptz null, "mostra_created_by" text null, "mostra_updated_by" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_site_settings_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_site_settings_featured_post_id" ON "test_site_settings" ("featured_post_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_site_settings_deleted_at" ON "test_site_settings" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "test_text" ("id" text not null, "title" text null, "body" text null, "mostra_area_id" text not null, "mostra_rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "test_text_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_text_mostra_area_id" ON "test_text" ("mostra_area_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_text_deleted_at" ON "test_text" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_test_text_area_id_rank" ON "test_text" ("mostra_area_id", "mostra_rank") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "test_post" add constraint "test_post_related_post_id_foreign" foreign key ("related_post_id") references "test_post" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table if exists "test_post" add constraint "test_post_author_id_foreign" foreign key ("author_id") references "test_post_author" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table if exists "test_post_test_post_tags" add constraint "test_post_test_post_tags_test_post_id_foreign" foreign key ("test_post_id") references "test_post" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_post_test_post_tags" add constraint "test_post_test_post_tags_test_post_tag_id_foreign" foreign key ("test_post_tag_id") references "test_post_tag" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_area" add constraint "test_area_post_id_foreign" foreign key ("post_id") references "test_post" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_area" add constraint "test_area_footer_id_foreign" foreign key ("footer_id") references "test_footer" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_area" add constraint "test_area_page_id_foreign" foreign key ("page_id") references "test_page" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_area" add constraint "test_area_product_page_id_foreign" foreign key ("product_page_id") references "test_product_page" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_area" add constraint "test_area_product_settings_id_foreign" foreign key ("product_settings_id") references "test_product_settings" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_image_text" add constraint "test_image_text_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_hero" add constraint "test_hero_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_card_grid" add constraint "test_card_grid_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_card" add constraint "test_card_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_accordion_item" add constraint "test_accordion_item_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "test_site_settings" add constraint "test_site_settings_featured_post_id_foreign" foreign key ("featured_post_id") references "test_post" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table if exists "test_text" add constraint "test_text_mostra_area_id_foreign" foreign key ("mostra_area_id") references "test_area" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_footer_id_foreign";`);

    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_page_id_foreign";`);

    this.addSql(`alter table if exists "test_post" drop constraint if exists "test_post_author_id_foreign";`);

    this.addSql(`alter table if exists "test_post" drop constraint if exists "test_post_related_post_id_foreign";`);

    this.addSql(`alter table if exists "test_post_test_post_tags" drop constraint if exists "test_post_test_post_tags_test_post_id_foreign";`);

    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_post_id_foreign";`);

    this.addSql(`alter table if exists "test_site_settings" drop constraint if exists "test_site_settings_featured_post_id_foreign";`);

    this.addSql(`alter table if exists "test_post_test_post_tags" drop constraint if exists "test_post_test_post_tags_test_post_tag_id_foreign";`);

    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_product_page_id_foreign";`);

    this.addSql(`alter table if exists "test_area" drop constraint if exists "test_area_product_settings_id_foreign";`);

    this.addSql(`alter table if exists "test_image_text" drop constraint if exists "test_image_text_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_hero" drop constraint if exists "test_hero_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_card_grid" drop constraint if exists "test_card_grid_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_card" drop constraint if exists "test_card_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_accordion_item" drop constraint if exists "test_accordion_item_mostra_area_id_foreign";`);

    this.addSql(`alter table if exists "test_text" drop constraint if exists "test_text_mostra_area_id_foreign";`);

    this.addSql(`drop table if exists "test_footer" cascade;`);

    this.addSql(`drop table if exists "test_menu_link" cascade;`);

    this.addSql(`drop table if exists "test_page" cascade;`);

    this.addSql(`drop table if exists "test_post_author" cascade;`);

    this.addSql(`drop table if exists "test_post" cascade;`);

    this.addSql(`drop table if exists "test_post_tag" cascade;`);

    this.addSql(`drop table if exists "test_post_test_post_tags" cascade;`);

    this.addSql(`drop table if exists "test_product_page" cascade;`);

    this.addSql(`drop table if exists "test_product_settings" cascade;`);

    this.addSql(`drop table if exists "test_area" cascade;`);

    this.addSql(`drop table if exists "test_image_text" cascade;`);

    this.addSql(`drop table if exists "test_hero" cascade;`);

    this.addSql(`drop table if exists "test_card_grid" cascade;`);

    this.addSql(`drop table if exists "test_card" cascade;`);

    this.addSql(`drop table if exists "test_accordion_item" cascade;`);

    this.addSql(`drop table if exists "test_site_settings" cascade;`);

    this.addSql(`drop table if exists "test_text" cascade;`);
  }

}
