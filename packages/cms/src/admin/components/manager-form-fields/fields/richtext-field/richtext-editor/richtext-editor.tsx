import { ContentEditable } from "@lexical/react/LexicalContentEditable"
import { LexicalExtensionComposer } from "@lexical/react/LexicalExtensionComposer"
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin"
import { clx, Text } from "@medusajs/ui"
import type { EditorState } from "lexical"
import { useRef, useState } from "react"
import { isDocument } from "../../../../../../shared/rich-text/utils/is-document"
import { isDocumentEmpty } from "../../../../../../shared/rich-text/utils/is-document-empty"
import { DEFAULT_FEATURES } from "../../../../../../shared/rich-text/features/constants/default-features"
import type { ManagerFormInputProps } from "../../types/input-props"
import { EDITOR_MIN_HEIGHT } from "../constants/editor-height"
import { MarkdownView } from "./markdown-view"
import { EditablePlugin } from "./editable-plugin"
import { buildFieldEditorExtension } from "./extensions/build-field-editor-extension"
import { listEditorStyles } from "./features/utils/list-editor-styles"
import { listFeatureMarkdownTransformers } from "./features/utils/list-feature-markdown-transformers"
import { listFieldFeatureParts } from "./features/utils/list-field-feature-parts"
import { FullScreenContext } from "./hooks/use-full-screen"
import { useFullScreenState } from "./hooks/use-full-screen-state"
import { EditorViewContext } from "./hooks/use-editor-view"
import { useEditorViewState } from "./hooks/use-editor-view-state"
import { Toolbar } from "./toolbar"
import type { RichTextDocument } from "../../../../../../shared/rich-text/types/document"
import type { RichTextSettings } from "../../../../../../shared/rich-text/types/settings"

type RichTextEditorProps = ManagerFormInputProps

/**
 * A Lexical editor bound to a form's value, a serialized document: the toolbar of the field's features,
 * its text, and undo and redo. It reads the value once, when it mounts, and writes each change back as
 * the document's JSON; a selection that moves changes nothing. The attributes `Form.Control` hands it go
 * to the editable area, so the label, the hint and the error point at it.
 *
 * The full-screen button lays the same wrapper over the whole Admin, with the field's label above the
 * toolbar and the text in a column. Only classes change, so the editor keeps its text, selection and
 * history. While full screen it is a modal dialog named after the field: Escape closes it, and Tab
 * stays inside it.
 *
 * In the Markdown view a text area takes the editable area's place and the attributes of `Form.Control`. The
 * editable area stays mounted and hidden, so the editor keeps its document and history. The features'
 * plugins, such as the drag handle, do not show. In a disabled field they do not show either.
 *
 * Built from Lexical's extensions under `LexicalExtensionComposer`, which renders no editable area of
 * its own. The entry of the Admin into Lexical, loaded through `RichTextField`; only it imports the
 * `editor/` folder.
 *
 * @param props - The field, its binding to the form, and what `Form.Control` hands it.
 */
const RichTextEditor = ({
  config,
  field,
  ...controlAttributes
}: RichTextEditorProps) => {
  // Only this input reads the settings, which the form that adds it sets.
  const settings = (config.settings as RichTextSettings | undefined) ?? {
    features: DEFAULT_FEATURES,
  }
  const wrapperRef = useRef<HTMLDivElement>(null)
  const fullScreen = useFullScreenState(wrapperRef)
  const { isFullScreen } = fullScreen
  const editorView = useEditorViewState()
  const isMarkdownView = editorView.view === "markdown"
  // A disabled field shows no plugin, such as the drag handle.
  const plugins = config.disabled
    ? []
    : listFieldFeatureParts(settings, (feature) => feature.plugins)
  // Kept in a disabled field, so the text does not move while a save locks the form.
  const editableClassNames = listFieldFeatureParts(
    settings,
    ({ editableClassName }) => (editableClassName ? [editableClassName] : [])
  )
  // The element around the editable area, where the plugins draw once it is mounted.
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null)
  // Built once per mounted field: a new extension would build a new editor and drop what was typed.
  const [extension] = useState(() =>
    buildFieldEditorExtension({
      name: field.name,
      initialState: isDocument(field.value)
        ? JSON.stringify(field.value)
        : undefined,
      disabled: config.disabled,
      settings,
    })
  )

  /**
   * Writes the editor's document to the form, or `null` once it holds no text, as the field stores it.
   *
   * @param editorState - The editor's state after a change.
   */
  const handleChange = (editorState: EditorState) => {
    const richTextDocument = editorState.toJSON() as RichTextDocument

    field.onChange(isDocumentEmpty(richTextDocument) ? null : richTextDocument)
  }

  return (
    <LexicalExtensionComposer extension={extension} contentEditable={null}>
      <FullScreenContext.Provider value={fullScreen}>
        <EditorViewContext.Provider value={editorView}>
          {/* One element in both states, so React keeps the editor; its children keep their places too. */}
          <div
            ref={wrapperRef}
            role={isFullScreen ? "dialog" : undefined}
            aria-modal={isFullScreen ? true : undefined}
            aria-label={isFullScreen ? config.label : undefined}
            className={clx(
              isFullScreen
                ? "bg-ui-bg-base fixed inset-0 z-50 flex flex-col"
                : "bg-ui-bg-field shadow-borders-base focus-within:shadow-borders-interactive-with-active rounded-md"
            )}
          >
            {isFullScreen && (
              <div className="border-b px-3 py-2">
                <Text size="small" leading="compact" weight="plus">
                  {config.label}
                </Text>
              </div>
            )}
            <Toolbar settings={settings} disabled={config.disabled} />
            <div
              className={clx(isFullScreen && "min-h-0 flex-1 overflow-y-auto")}
              // Inline, as the dashboard's styles hold no `overscroll-*` class.
              style={
                isFullScreen ? { overscrollBehavior: "contain" } : undefined
              }
            >
              <div
                ref={setAnchor}
                className={clx(
                  "relative",
                  isFullScreen && "mx-auto w-full max-w-[720px]"
                )}
              >
                {/* Hidden, not unmounted, in the Markdown view, so React keeps the editor. */}
                <ContentEditable
                  {...(isMarkdownView ? {} : controlAttributes)}
                  onBlur={field.onBlur}
                  className={clx(
                    "txt-small text-ui-fg-base py-2 pl-3 pr-3 outline-none",
                    // A feature's class, such as room for the drag handle, replaces the core's padding.
                    editableClassNames,
                    isMarkdownView && "hidden"
                  )}
                  // Inline, as the dashboard's styles hold no class of this height.
                  style={{ minHeight: EDITOR_MIN_HEIGHT }}
                />
                {isMarkdownView && (
                  <MarkdownView
                    {...controlAttributes}
                    transformers={listFeatureMarkdownTransformers(settings)}
                    disabled={config.disabled}
                    onBlur={field.onBlur}
                  />
                )}
              </div>
            </div>
            {anchor &&
              !isMarkdownView &&
              plugins.map((Plugin, index) => (
                <Plugin key={index} anchorElem={anchor} />
              ))}
            {/* The Markdown view merges its changes into one history entry, and the form needs them too. */}
            <OnChangePlugin
              ignoreHistoryMergeTagChange={false}
              ignoreSelectionChange
              onChange={handleChange}
            />
            <EditablePlugin disabled={config.disabled} />
            <style>{listEditorStyles().join("\n")}</style>
          </div>
        </EditorViewContext.Provider>
      </FullScreenContext.Provider>
    </LexicalExtensionComposer>
  )
}

export default RichTextEditor
