import { model } from "@medusajs/framework/utils"
import { DocumentStatus } from "../../../lib/collection"

/**
 * One saved state of a document of any collection: its whole content as a write body, its number, and
 * whether it is a draft or the state a publish made live.
 *
 * `locale` names the version's stream: `null` for the base values and the layout of blocks, or a
 * language's code for that language's translations. Each stream has its own numbers and its own latest
 * version, so each unique index is split in two: Postgres takes two `null` values as distinct.
 *
 * `latest` marks the version the Admin edits, at most one per stream; `changed_fields` names what
 * differs from the version before it; `draft_fields` names, in a language's stream, what its draft changed
 * since the draft began, which **Publish** of the language writes, and stays empty in the base stream;
 * `change_type` tells the history what made the version, one of
 * `CmsVersionChangeType`, and `restored_from` the number of the version a restore brought back. As in
 * Medusa's `OrderChange`, the type is text, so a new one needs no migration.
 */
export const MostraCmsVersion = model
  .define("mostra_cms_version", {
    id: model.id({ prefix: "cmsver" }).primaryKey(),
    collection: model.text(),
    document_id: model.text(),
    locale: model.text().nullable(),
    version: model.number(),
    snapshot: model.json(),
    status: model.enum(DocumentStatus),
    latest: model.boolean().default(false),
    changed_fields: model.array(),
    draft_fields: model.array().default([]),
    change_type: model.text(),
    restored_from: model.number().nullable(),
    created_by: model.text().nullable(),
  })
  .indexes([
    {
      name: "IDX_mostra_cms_version_document",
      on: ["collection", "document_id", "created_at"],
      where: { deleted_at: null },
    },
    {
      name: "IDX_mostra_cms_version_latest_base",
      on: ["collection", "document_id"],
      unique: true,
      where: { latest: true, locale: null, deleted_at: null },
    },
    {
      name: "IDX_mostra_cms_version_latest_locale",
      on: ["collection", "document_id", "locale"],
      unique: true,
      where: { latest: true, locale: { $ne: null }, deleted_at: null },
    },
    {
      name: "IDX_mostra_cms_version_number_base",
      on: ["collection", "document_id", "version"],
      unique: true,
      where: { locale: null, deleted_at: null },
    },
    {
      name: "IDX_mostra_cms_version_number_locale",
      on: ["collection", "document_id", "locale", "version"],
      unique: true,
      where: { locale: { $ne: null }, deleted_at: null },
    },
  ])
