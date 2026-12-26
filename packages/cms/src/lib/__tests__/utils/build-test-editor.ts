import type {
  RichTextEditor,
  RichTextFormat,
} from "../../config/admin-shared/types/rich-text-editor"
import { buildRichText } from "./build-rich-text"

/** A document of the test editor. It has no key of Lexical's, so the tests show that the CMS reads none. */
export type TestRichText = { type: "lines"; lines: string[] }

/** The settings of the test editor. */
export type TestEditorSettings = {
  /** The most lines a document may have. No limit when left out. */
  maxLines?: number
}

/** The name the test editor has in the config. */
export const TEST_EDITOR_NAME = "test-editor"

/** What the test editor says of a value that is no document. */
export const TEST_DOCUMENT_MESSAGE = "Send a list of lines"

/**
 * Tells whether a value is a document of the test editor.
 *
 * @param value - The value.
 * @returns Whether it holds a list of texts.
 */
const isTestDocument = (value: unknown): value is TestRichText => {
  const lines = (value as TestRichText | null | undefined)?.lines

  return Array.isArray(lines) && lines.every((line) => typeof line === "string")
}

/**
 * Parses a text as JSON.
 *
 * @param text - The text.
 * @returns What the JSON holds, or `undefined` for a text that is no JSON.
 */
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

/** The format of the test editor. */
export const TEST_FORMAT: RichTextFormat<TestEditorSettings> = {
  /**
   * Reads a document, its JSON, or a plain text, whose lines become the document's.
   *
   * @param value - The value.
   * @returns The document, or `null`.
   */
  parse(value) {
    if (typeof value !== "string") {
      return isTestDocument(value) ? value : null
    }

    const document = parseJson(value)

    if (isTestDocument(document)) {
      return document
    }

    return value === "" ? null : buildRichText(value)
  },
  isDocument: isTestDocument,
  /**
   * Tells whether every line of a document is blank.
   *
   * @param document - The document.
   * @returns Whether it is empty.
   */
  isEmpty(document: TestRichText) {
    return document.lines.every((line) => line.trim() === "")
  },
  /**
   * Finds what a field refuses in a value.
   *
   * @param document - The value.
   * @param settings - The field's settings.
   * @returns The message, or `undefined`.
   */
  findError(document, { maxLines = Infinity }) {
    if (!isTestDocument(document)) {
      return TEST_DOCUMENT_MESSAGE
    }

    return document.lines.length > maxLines
      ? `Use at most ${maxLines} lines`
      : undefined
  },
  /**
   * Writes a document's lines.
   *
   * @param document - The document.
   * @returns The text.
   */
  formatPlainText(document: TestRichText) {
    return document.lines.join("\n")
  },
}

/**
 * Builds the editor the unit tests run on, in place of the one of a package. A field's editor takes over the
 * settings of the config's.
 *
 * @param settings - The editor's settings.
 * @param name - The editor's name, for a test with two editors.
 * @returns The editor.
 */
export const buildTestEditor = (
  settings: TestEditorSettings = {},
  name: string = TEST_EDITOR_NAME
): RichTextEditor<TestEditorSettings> => ({
  name,
  format: TEST_FORMAT,
  /**
   * Resolves the settings over those of the config's editor.
   *
   * @param input - The settings of the config's editor.
   * @returns The settings.
   */
  prepareSettings({ rootSettings }) {
    return { ...rootSettings, ...settings }
  },
})
