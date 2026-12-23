import { model } from "@medusajs/framework/utils"
import { describeModel } from "../describe-model"
import { TestArea, TestCardGrid, TestPost } from "../../__tests__/fixtures"

describe("describeModel", () => {
  it("names the model and its table", () => {
    const description = describeModel(TestPost)

    expect(description.name).toBe("TestPost")
    expect(description.tableName).toBe("test_post")
  })

  it("describes a column's type, nullability, default and search", () => {
    const { columns } = describeModel(TestPost)
    const findColumn = (name: string) =>
      columns.find((candidate) => candidate.name === name)

    expect(findColumn("title")).toMatchObject({
      dataType: "text",
      nullable: true,
      searchable: true,
    })
    expect(findColumn("featured")).toMatchObject({
      dataType: "boolean",
      hasDefault: true,
    })
    expect(findColumn("layout")?.choices).toEqual(["standard", "wide"])
    expect(findColumn("notes")).toMatchObject({
      nullable: false,
      hasDefault: false,
    })
  })

  it("marks a column translatable only when the model does", () => {
    const Translated = model.define("test_translated", {
      id: model.id({ prefix: "ttr" }).primaryKey(),
      title: model.text().translatable().nullable(),
      subtitle: model.text().nullable(),
    })
    const translatable = describeModel(Translated).columns.map(
      ({ name, translatable }) => [name, translatable]
    )

    expect(translatable).toEqual(
      expect.arrayContaining([
        ["title", true],
        ["subtitle", false],
        ["created_at", false],
      ])
    )
  })

  it("marks no foreign key translatable", () => {
    const { foreignKeyColumns } = describeModel(TestArea)

    expect(foreignKeyColumns.length).toBeGreaterThan(0)
    expect(foreignKeyColumns.every(({ translatable }) => !translatable)).toBe(
      true
    )
  })

  it("reads the id prefix", () => {
    expect(describeModel(TestPost).idPrefix).toBe("tpost")
  })

  it("marks a column unique through the model's indexes or .unique()", () => {
    const Coded = model
      .define("test_coded", {
        id: model.id({ prefix: "tcod" }).primaryKey(),
        code: model.text().unique(),
        pair_a: model.text(),
        pair_b: model.text(),
      })
      .indexes([{ on: ["pair_a", "pair_b"], unique: true }])
    const isUnique = (name: string) =>
      describeModel(Coded).columns.find((candidate) => candidate.name === name)
        ?.unique

    expect(
      describeModel(TestPost).columns.find(({ name }) => name === "slug")
        ?.unique
    ).toBe(true)
    expect(isUnique("code")).toBe(true)
    expect(isUnique("pair_a")).toBe(false)
  })

  it("leaves relations out of the columns, a belongsTo's foreign key among them", () => {
    const names = describeModel(TestArea).columns.map(({ name }) => name)

    expect(names).not.toContain("post")
    expect(names).not.toContain("post_id")
  })

  it("names a belongsTo's foreign key as Medusa does", () => {
    const Target = model.define("test_target", {
      id: model.id({ prefix: "ttgt" }).primaryKey(),
      featured_in: model.hasMany(() => Referrer, {
        mappedBy: "featuredTarget",
      }),
      linked_in: model.hasMany(() => Referrer, { mappedBy: "linked" }),
    })
    const Referrer = model.define("test_referrer", {
      id: model.id({ prefix: "tref" }).primaryKey(),
      featuredTarget: model
        .belongsTo(() => Target, { mappedBy: "featured_in" })
        .nullable(),
      linked: model
        .belongsTo(() => Target, {
          mappedBy: "linked_in",
          foreignKeyName: "link_target_id",
        })
        .nullable(),
    })
    const findForeignKey = (relation: string) =>
      describeModel(Referrer).relations.find(({ name }) => name === relation)
        ?.foreignKey

    expect(findForeignKey("featuredTarget")).toBe("featured_target_id")
    expect(findForeignKey("linked")).toBe("link_target_id")
    expect(
      describeModel(Target).relations.map(({ foreignKey: key }) => key)
    ).toEqual([undefined, undefined])
  })

  it("gives a manyToMany its key of ids, which is no column of the table", () => {
    const Tag = model.define("test_ids_tag", {
      id: model.id({ prefix: "titg" }).primaryKey(),
      posts: model.manyToMany(() => Post, { mappedBy: "tags" }),
      featuredPosts: model.manyToMany(() => Post, {
        mappedBy: "relatedTags",
      }),
    })
    const Post = model.define("test_ids_post", {
      id: model.id({ prefix: "tipo" }).primaryKey(),
      tags: model.manyToMany(() => Tag, { mappedBy: "posts" }),
      relatedTags: model.manyToMany(() => Tag, { mappedBy: "featuredPosts" }),
    })
    const description = describeModel(Post)

    expect(description.relations.map(({ idsKey }) => idsKey)).toEqual([
      "tag_ids",
      "related_tag_ids",
    ])
    expect(description.idsKeyColumns).toEqual([
      expect.objectContaining({
        name: "tag_ids",
        dataType: "array",
        nullable: true,
      }),
      expect.objectContaining({ name: "related_tag_ids" }),
    ])
    expect(description.columns.map(({ name }) => name)).not.toContain("tag_ids")
    expect(description.foreignKeyColumns).toEqual([])
  })

  it("describes relations with their type, target, model and nullability", () => {
    const { relations } = describeModel(TestArea)

    expect(relations).toEqual(
      expect.arrayContaining([
        {
          name: "post",
          type: "belongsTo",
          target: "TestPost",
          model: TestPost,
          nullable: true,
          foreignKey: "post_id",
        },
        {
          name: "card_grids",
          type: "hasMany",
          target: "TestCardGrid",
          model: TestCardGrid,
          nullable: false,
        },
      ])
    )
  })

  it("reads the relations a delete cascades to, and the check expressions", () => {
    const { cascades, checks } = describeModel(TestArea)

    expect(cascades).toEqual([
      "card_grids",
      "image_texts",
      "cards",
      "heroes",
      "texts",
      "accordion_items",
    ])
    expect(checks).toEqual([
      "num_nonnulls(post_id, footer_id, page_id, product_page_id, product_settings_id) = 1",
    ])
  })

  it("leaves a check written as a function out of the checks", () => {
    const Checked = model
      .define("test_checked", { id: model.id({ prefix: "tchk" }).primaryKey() })
      .checks([{ name: "CHK_fn", expression: () => "true" }])

    expect(describeModel(Checked).checks).toEqual([])
  })
})
