import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261218180924 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "test_recipe_test_tags" ("test_recipe_id" text not null, "test_tag_id" text not null, constraint "test_recipe_test_tags_pkey" primary key ("test_recipe_id", "test_tag_id"));`);

    this.addSql(`alter table if exists "test_recipe_test_tags" add constraint "test_recipe_test_tags_test_recipe_id_foreign" foreign key ("test_recipe_id") references "test_recipe" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table if exists "test_recipe_test_tags" add constraint "test_recipe_test_tags_test_tag_id_foreign" foreign key ("test_tag_id") references "test_tag" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "test_recipe_test_tags" cascade;`);
  }

}
