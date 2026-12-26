import { defineRichTextEditor } from "@mostrajs/cms/admin-extensions"
import { EDITOR_NAME } from "../shared/constants/editor-name"
import { lexicalFormat } from "../shared/lexical-format"

// Medusa sets this file's name. It runs the file when the Admin starts, before a form opens.
defineRichTextEditor(EDITOR_NAME, {
  format: lexicalFormat,
  load: () => import("./editor"),
})
