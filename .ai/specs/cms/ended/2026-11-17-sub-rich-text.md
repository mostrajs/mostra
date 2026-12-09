# Rich Text

**Date:** 2026-11-17
**Status:** done
**Area:** backend | admin
**Related:** [main-spec](../2026-11-04-main-spec.md),
[sub-collections-and-documents](./2026-11-04-sub-collections-and-documents.md),
[sub-cms-translations](../2026-11-06-sub-cms-translations.md),
[sub-rich-text-features](./2026-11-20-sub-rich-text-features.md),
[sub-storefront-rendering](./2026-11-29-sub-storefront-rendering.md),
[sub-rich-text-blocks](../2026-11-29-sub-rich-text-blocks.md)

> Folder: `.ai/specs/cms/ended/`
> Filename: `2026-11-17-sub-rich-text.md`

## TLDR

A `richtext` field type: formatted text edited with Lexical, on any `model.text()` column of a collection
or a block, with no model change (main spec D25). The column holds Lexical's document as a JSON string,
so `.translatable()` keeps working; the APIs hand the document as an object, and each storefront renders
its nodes. What the editor offers is configured by **features**: global defaults under the config's
`richText`, which a field replaces or extends with its own `features`. The server checks every saved
document against the features of its field, without Lexical. This sub-spec takes over sub-phase 1g of
`sub-collections-and-documents`.

Phase 3 grows the editor, after the [Lexical playground](https://playground.lexical.dev/): a full-screen
mode for a long text, Markdown shortcuts, and more features, each joining the format by addition. It
adds nothing of a Notion-like block editor (Settled, 2026-11-29).

## Settled

User, 2026-12-03, after 3k:

- **3d builds the horizontal rule alone.** The checklist is dropped from Phase 3: no
  `ChecklistFeature()`, no `checklist` key, no check list node in the editor. This narrows "3d Rule
  and checklist" in Phasing and "New features (3c and 3d)".

User, 2026-12-03, after the review of 3l:

- **The Markdown view becomes a feature, and actions are gone:** `markdownView` with
  `MarkdownViewFeature()`, outside `DEFAULT_FEATURES`, so it stays off by default. A field has one list,
  `features`, and each feature decides what it does: its definition says what a document may hold, and
  its Admin entry what it brings to the editor. The "Actions" menu is a place for an item,
  `placement: "actions"`, not a kind of config. This replaces "The Markdown view stays an action" and
  "The Markdown view is an action the host turns on" below, and 3k's Actions table.
- **`admin.actions` is removed before its first release.** It came with 3i, whose changeset is still
  unreleased (0.2.0 on npm), so no host loses a key. The changeset of 3i is rewritten for the feature.
  This is 3m, after 3l's commits and before 3k.
- **The release's rich text changesets become one,** `.changeset/rich-text-editor.md`, as the
  plugin's changeset rules ask for steps of one feature before a release. Its only behaviour change is
  the full-screen button, which 0.2.0 shipped: a field with a list of its own loses it until the list
  holds `FullScreenFeature()`. The Markdown shortcuts and the drag handle are new in this release, so a
  field without them loses nothing. This narrows "A field with a list of its own loses the three" below.
- **A changeset is written once per branch, when the PR is about to open** (SDLC.md, "Work
  lifecycle"), from the branch's commits, the last release tag and the changesets already on `develop`.
  A step of this spec no longer writes one: "a `patch` changeset" in a step's text means the release
  note the branch's changeset holds.

User, 2026-12-03, after 3j:

- **Each feature brings its own part of the editor, in one entry of an Admin registry, `EDITOR_FEATURES`,**
  as `FEATURE_DEFINITIONS` holds what the server reads, and as Payload's client features bring their
  plugins, toolbar groups and Markdown transformers. The editor, the toolbar, the shortcuts and the
  Markdown view gather what the field's features bring and name no feature themselves. A feature's
  options, such as a link's policy, sit with that feature. This is 3l, before 3k, so the docs describe
  the editor as it stays.
- **The core stays in `buildFieldEditorExtension`:** what loads any stored document, whatever the field
  allows, and the guard, which refuses what the field lacks.
- **The same shape fits every feature, 3d's, 3e's and a host's in 3g included** (user, 2026-12-03). A
  feature brings two kinds of parts: those every registered feature applies in any field, its nodes,
  theme classes and styles, so a stored document always loads and shows, and those only a field with the
  feature applies. The guard refuses the commands a feature names in a field without it, so it names no
  feature itself. Full screen is the one exception: its layer stays in the editor's core, and the
  feature brings its button only.

User, 2026-12-02, after the review of 3i:

- **Markdown shortcuts, full screen and the drag handle become features,** as Payload keeps editor-only
  features such as `FixedToolbarFeature` in its one list: `markdownShortcuts` with
  `MarkdownShortcutsFeature()`, `fullScreen` with `FullScreenFeature()`, and `dragHandle` with
  `DragHandleFeature()`. They join `DEFAULT_FEATURES`, so a field on the defaults works as before, and a
  field or the config can leave them out. Each owns no node and no format, so the server checks nothing
  for it. This replaces "always on" in the two Settled groups below, and amends main spec D33: a feature
  that owns no node and no format works in the editor only.
- **`markdownShortcuts` covers pasted Markdown too,** as the paste reads with the shortcuts'
  transformers.
- **The Markdown view stays an action.** `features` hold what a field can do, in its document and in the
  editor. `admin.actions` hold the items of the "Actions" menu.
- **A field with a list of its own loses the three** after the upgrade, as a list replaces the defaults,
  until the host adds them. The changeset says so, with the code to add.
- **3j builds the features, after the commits of 3i and the fix its review asks for. 3k moves rich text
  to a docs page of its own,** `docs/rich-text.md`, with one Features table and one Actions table, each
  with a "Default" column, in the layout of "Rich text docs (3k)".

User, 2026-12-02, after the review of the steps of 3i:

- **The Markdown view is an action the host turns on.** `features` and `admin.actions` are separate
  lists, as they do different jobs: the features decide what a document may hold and which toolbar
  controls show, and the actions are the items of the "Actions" menu. By main spec D33 an action is an
  editor hint, as it changes nothing a save accepts, so it sits under `admin`. `admin.actions` takes the
  shape of `features`, on a field and in the config's `richText.admin.actions`, with the factory
  `MarkdownViewAction()`. No action is on by default, and a field without one shows no "Actions" menu.
- **One kind of item for the toolbar and the menu,** so anyone can add to either later. `ToolbarControl`
  becomes `EditorItem`, with a `placement`, the `views` it works in, and `readOnly` for an item that
  works in a disabled field. The toolbar and the menu work out `disabled` in one place, so in the
  Markdown view the rich text controls show disabled without knowing the view exists. A host's own item
  in 3g has the same type.
- **Full screen, the drag handle and the Markdown shortcuts stay always on** (replaced after the review
  of 3i: they become features in 3j). None of them becomes an
  action or gets a switch.

User, 2026-12-02, before the steps of 3i:

- **The Markdown view blocks nothing, as the playground does.** Opening the view writes the document as
  Markdown and reads it straight back with the field's transformers, and each change in the text area
  does the same. Underline, subscript and superscript, which Markdown cannot write, leave their text
  unformatted, and nothing warns. What the field no longer allows stays as its Markdown in a paragraph,
  such as `## Title` or `**bold**`, which a save accepts. This replaces the disabled action of the
  Settled before the steps of 3b and 3d.
- **A visit to the view is one undo step.** The update that opens the view enters the history, and each
  change after it merges into that entry with `HISTORY_MERGE_TAG`. Back in rich text, one Cmd+Z returns
  the document to how it was before the view opened, formats included.

User, 2026-12-02, before the steps of 3b and 3d:

- **3b comes before 3d.** The user adds `@lexical/markdown` 0.53.0 to `dependencies` for 3b, and moves
  `@lexical/extension` there for 3d, as the agent runs no `yarn install`.
- **The horizontal rule is `@lexical/extension`'s,** through `HorizontalRuleExtension`, on the Extension
  API the editor moved to in 1c. `@lexical/react`'s `HorizontalRuleNode` is not registered.
- **A checklist item draws its box with a class of the plugin's own,** in a rule of `EDITOR_STYLES`, as
  the list markers do: the dashboard holds no class that draws a box.
- **The shortcuts always run:** no switch turns them off, globally or on a field. (Replaced after the
  review of 3i: `markdownShortcuts` is a feature from 3j.)
- **Pasted Markdown joins 3b,** ahead of 1e: a paste of plain text turns its Markdown into what the
  field allows, with the shortcuts' transformers.
- **Blocks can be moved, in 3h:** a drag handle beside each top-level block, as Lexical's
  `website-notion` example builds it on 0.53.0. No keyboard shortcut moves a block (user, 2026-12-02,
  after the review of 3h): Option+Shift+Up and Down select to a paragraph's edge on macOS. This
  amends the Settled of 2026-11-29 for the drag handle only: the slash menu and the "+" button stay out.
- **3g also takes a host's own toolbar actions,** registered through the Admin extension registry, as
  the playground's actions bar shows. Of the playground's own actions, only the Markdown view is built,
  in 3i: the JSON import and export, sharing, speech and the read-only lock are not.
- **3i edits a field as Markdown,** from an "Actions" menu at the end of the toolbar, which 3g's actions
  join later. The view is a text area holding the document's Markdown, not the playground's code
  block, and each change in it turns into the document at once with the field's transformers, so the
  form always holds a valid document and a save stores the same in either view. Links show as
  `[text](url)`, which the server checks on a save. What Markdown cannot write is settled before the
  steps of 3i. In the view,
  the toolbar's formats, block type menu, lists, link, undo and redo are disabled but shown, full
  screen works, and the menu offers the way back to rich text.

User, 2026-12-02, after the review of the rich text domain:

- **Rich text gets an entry of its own, `@mostrajs/cms/shared/rich-text`, and leaves `./shared`.** A
  name does not repeat its folder (`codee-ts-code-conventions`), so the entry drops "rich text" from
  its names: `validateDocument`, `parseDocument`, `isDocumentEmpty`, `isDocument`, `buildRenderTree`,
  `findFeature`, `DEFAULT_FEATURES`, `HEADINGS`. `formatPlainText`, `formatHtml` and the factories keep
  their names. The types keep the `RichText` prefix, as `Document` and `Node` are DOM's. `./shared`
  keeps the sanitizers and the slug. No alias keeps an old name: the change is breaking, a `minor`
  below 1.0, and its changeset lists each old name with its new one.
- **The folder's shared constants go to `constants.ts`,** as its shared types go to `types.ts`: the
  depth limit, Lexical's format bits, which the format features take, and the message of an
  unreadable node. A constant one file uses stays in it, as where each node type may sit stays in the
  check's walk. [sub-code-layout](./2026-12-02-sub-code-layout.md) splits both files into `constants/`
  and `types/`, one file per subject (user, 2026-12-02).
- **The check splits by its rules, in `validate/`,** a unit read through its entry as `render/` is:
  the walk, a text node's rules, an element's attributes, and which features own a node.
  `render/build-render-tree.ts` stays one file, as its builders recurse through each other.

User, 2026-12-01, answering the open questions of Phase 3:

- **The five text formats join the defaults, and the new nodes do not.** Underline, strikethrough,
  inline code, subscript, and superscript join `DEFAULT_RICH_TEXT_FEATURES`, as Payload's
  `defaultEditorFeatures` hold them. A renderer that ignores a format bit shows the text unstyled, so a
  storefront that renders by hand loses only the style. The horizontal rule and the checklist stay
  outside the defaults: a node a hand-written renderer does not know can break it or drop its text. A
  host turns them on in `richText` or on a field.
- **Text formats:** underline, strikethrough, inline code, subscript and superscript, Lexical's bits 8,
  4, 16, 32 and 64. Highlight (128) and the case transforms (256, 512, 1024) are left out as
  presentation (Settled, 2026-11-29).
- **New blocks:** a horizontal rule and a checklist, in 3d. A code block waits for a later sub-phase,
  as it needs `@lexical/code`, a syntax highlighter in the Admin, and `code-highlight` nodes the format
  would have to document.
- **No floating toolbar** over a selection. The fixed toolbar stays the one place a control lives, in
  full screen too. Markdown shortcuts stay in (3b).
- **No tables and no embeds now.** A video or a map comes as a host's block through `BlocksFeature`
  ([sub-rich-text-blocks](../2026-11-29-sub-rich-text-blocks.md)), so the plugin keeps no iframe policy.
  Tables are not planned in Phase 3, as `@lexical/table` brings a cell menu, merged cells and a
  renderer of its own.
- **Payload's keys and factories:** `underline`, `strikethrough`, `inlineCode`, `subscript`,
  `superscript`, `horizontalRule` and `checklist`, with `UnderlineFeature()`, `InlineCodeFeature()`,
  `ChecklistFeature()` and the rest. A format feature's definition names Lexical's format in a new
  `textFormat` key beside `formatBit`, which the format guard reads instead of the feature's key, as
  `inlineCode` is Lexical's `code`.

User, 2026-11-29:

- **Phase 3 is the editor's next additions:** a full-screen mode and more of what the Lexical playground
  offers, within the format's rules. A Notion-like block editor is not built: no slash menu, no drag
  handle on a block, no "+" button beside one.

User, 2026-11-20:

- **Features carry their options, in the common CMS shape:** factories such as `HeadingFeature({
  enabledHeadingSizes })` and `LinkFeature({ linkPolicy })`, with that shape's keys and
  `{ defaultFeatures, rootFeatures }`; `headings` and a field's `linkPolicy` move into their features.
  Specified in [sub-rich-text-features](./2026-11-20-sub-rich-text-features.md). Features, Config
  and Contracts below show that shape (2026-12-02).

User, 2026-11-16 and 2026-11-17:

- **Storage:** Lexical's JSON in a `text` column, as D25 has it. Medusa's `.translatable()` exists on
  `model.text()` only (`@medusajs/utils` 2.22.7 `dist/dml/properties/text.d.ts:67`), and the Translation
  module keeps a translation as the field's value under its name, whatever the text holds
  (`@medusajs/translation` 2.22.7 `dist/models/translation.js:32`); a `json` column cannot be translated.
- **Store output:** the Lexical document as an object; no HTML is built or stored. The README gives a
  small React renderer. (Replaced by the renderers of
  [sub-storefront-rendering](./2026-11-29-sub-storefront-rendering.md), `RichText` and
  `formatHtml`.)
- **Features:** global defaults under the config's top-level `richText`, beside `media` and `maxDepth`;
  a field replaces or extends them; the server checks a document against its field's features.
  Features are named, so a later one - images from the library, links to products, a host's own - joins
  without changing the contract.
- **The type's name:** `richtext`, as `textarea` and `combobox` are written.
- **Input safety** follows main spec D36: a document is refused at the input, never rewritten; its
  links follow the config's one `linkPolicy`, shared with the `url` field type of `sub-input-safety`.
- **Translations** are edited in the plugin's Admin, a document in one language at a time, with the same
  editor per language ([sub-cms-translations](../2026-11-06-sub-cms-translations.md)); Medusa's
  **Settings -> Translations** would show the stored JSON.

User, 2026-11-17, with the steps of 1b:

- **Element attributes:** no alignment; an indent only in a list item, so nested lists come with `list`;
  a paragraph's `textStyle` empty and its `textFormat` within the field's features (Features).
- **Test columns:** `callout.body` of the test module becomes `richtext`, and `TestRecipe` gets a
  nullable `summary` column as a document's `richtext` field, whose migration the user generates.
- **Sub-phases:** the field is split into 1b, the server with the 1a editor, and 1c, the toolbar, the
  paste and the version view.
- **Lexical's extension API** (user, 2026-11-17, after 1b): the editor moves off `LexicalComposer`,
  deprecated in `@lexical/react` 0.53.0, and off the legacy `RichTextPlugin` and `HistoryPlugin` in a
  sub-phase of its own, before the toolbar; the toolbar and the paste become 1d.
- **The editor as it stands after 1d** (user, 2026-11-17): enough for now; 1e, Phase 3 and the
  editor's smaller additions are deferred, to be taken up later. Phase 2 stays, as the store read of
  `sub-collections-and-documents` 1h returns rich text.
- **Toolbar** (user, 2026-11-17, with the steps of 1d): undo and redo buttons; the history keeps at most
  100 steps, a constant of the plugin with no config key; Cmd+K opens the link popover. A command adding
  a format or a block outside the field's features does nothing, from the toolbar or a shortcut; one
  removing it works, so a document saved before the field lost a feature can be cleaned up. The paste
  filter and the version view move to 1e.

## Problem

A page or a block has plain text only: `text` in one line, `textarea` in several. A description, an
article's body or a block's copy cannot carry headings, lists, links or emphasis, and a project that
needs them would store HTML or Markdown in a `textarea`, unchecked and unrendered.

## Current State and Evidence

- `src/lib/field/types.ts` - `FieldKind` has no rich text; `src/lib/config/types.ts` - `FieldConfig` is
  `PlainField | TextField | SelectField | ComboboxField | SlugField | MediaField`, and `Config` has
  `media`, `maxDepth` and `versions` as global keys.
- `src/lib/config/types.ts` `FieldBase` (main spec D33) - a top-level key of a field is a data rule the
  server enforces and the Admin mirrors; `admin` holds hints only. `features` changes what a save
  accepts, so it is top-level.
- `src/lib/document/build-document-schema.ts` - one schema builder per field kind (`case "text"` and the
  rest), run by the server (`find-document-errors.ts`) and by the Admin's live validation alike.
- `src/workflows/cms/steps/update-cms-document-content.ts` `listStoredRows` - the compensation writes
  back `row[column]` from the stored document the workflow read, as the read returned it.
- `src/workflows/cms/steps/prepare-cms-version-snapshot.ts:157-168` - `changed_fields` compares each
  field's `JSON.stringify` in the snapshot with the one in `previous`, which is the latest version's
  snapshot or, for a document without versions, its stored row (`update-cms-document.ts:204`,
  `publish-cms-document.ts:135`).
- `src/workflows/cms/utils/build-admin-document.ts` `completeAdminDocumentRead` - finishes the Admin's
  read at any depth with the shape the media read carries (`MediaPlacement`, `src/lib/media/types.ts`),
  as the read before it runs in a `transform()` without the registry.
- `src/admin/components/manager-form-fields/` is the form toolkit: `eslint.config.*`'s
  `no-restricted-imports` refuses its imports of `lib`, `api`, `workflows` and `cms`.
  `fields/custom-field/custom-field.tsx:63` loads a component lazily through `getLazyComponent`.
- `@lexical/react` 0.53.0 `dist/LexicalComposer.d.ts` - `LexicalComposer` is `@deprecated`, "superseded
  by `LexicalExtensionComposer`" and "expected to be removed in a future major release"; it takes no
  extensions, so a feature Lexical ships as an extension cannot reach an editor built on it.
  `dist/LexicalRichTextPlugin.d.ts` and `dist/LexicalHistoryPlugin.d.ts` call themselves legacy plugins,
  replaced by `RichTextExtension` (`@lexical/rich-text`) and `HistoryExtension` (`@lexical/history`, which
  the plugin does not declare). The language service's deprecation diagnostics (6385, 6387) over `src/`
  flag `LexicalComposer` alone, in `richtext-editor.tsx`; `tsc` reports none of them.
- `@lexical/react` 0.53.0 `dist/LexicalExtensionComposer.d.ts` - takes one root `extension`, which must be
  stable across renders (module scope or `useMemo`), and renders a `ContentEditable` of its own unless
  `contentEditable` is `null`. A root extension (`defineExtension` from `lexical`,
  `dist/extension-core/types.d.ts`) carries `namespace`, `nodes`, `theme`, `editable`, `onError` and
  `$initialEditorState`, and its `dependencies`.
- `lexical` 0.53.0 `dist/Lexical.dev.js:22669` - the core binds Cmd+B, Cmd+I and Cmd+U to
  `FORMAT_TEXT_COMMAND` whatever the editor's toolbar offers, so the 1b editor underlines on Cmd+U and
  the save is then refused ("Remove the underline formatting").
- `@lexical/link` 0.53.0 `dist/LexicalLinkExtension.d.ts` - `LinkExtension` takes `validateUrl`, which
  `TOGGLE_LINK_COMMAND` applies and which turns a pasted URL over a selection into a link.
  `@lexical/history` `HistoryConfig` has `maxDepth` (unbounded by default; each step holds a whole
  editor state) and its output the `canUndo` and `canRedo` signals, read in React with
  `useExtensionSignalValue` (`@lexical/react` `dist/useExtensionSignalValue.d.ts`).
- `$setBlocksType`, which turns the selected blocks into headings, a quote or paragraphs, is exported by
  `@lexical/selection` 0.53.0 only, a dependency of `@lexical/rich-text` the plugin does not declare.
  `@medusajs/icons` has `link`, `list-bullet` and `arrow-uturn-left`, and no bold, italic, numbered list
  or quote icon.
- `@medusajs/admin-bundler` 2.22.7 `dist/index.js:1617-1672` - `medusa plugin:build` leaves out of the
  plugin's Admin bundle every package in `dependencies`, `peerDependencies` and `devDependencies`, and
  emits dynamic imports as `_chunks/`. The host's Vite resolves those packages from the host's
  `node_modules`, so Lexical must be one of the plugin's `dependencies`, which the plugin has none of
  yet.
- `sub-collections-and-documents`, "Rich text" and sub-phase 1g, written before features - moved here
  and rewritten; 1g there points here.
- [sub-cms-translations](../2026-11-06-sub-cms-translations.md), Current State - Medusa applies a
  translation only when its `typeof` matches the stored value's: a translated document is a string, as
  the base value is.
- The document routes take bodies up to 2 MB
  (`src/api/admin/cms/collections/[collection]/documents/middlewares.ts:26`); Lexical's JSON is verbose,
  and a save sends the whole document.
- Lexical 0.53.0 is the latest version (published 2026-10-28); `@lexical/react` needs React 18 or later
  and lists `yjs` as an optional peer. Its serialized `text` node carries `format` as a bitmask (bold 1,
  italic 2, strikethrough 4, underline 8, code 16, ...) and `style` as CSS text, which a paste from a
  word processor fills; `list` carries `listType` (`bullet`, `number`, `check`); `@lexical/link` also has
  an `autolink` node, which its auto-link plugin writes. Neither `@medusajs/ui` nor the dashboard ships an editor.

For Phase 3 (read 2026-11-29):

- `richtext-field/editor-min-height.ts` - the editable area is at least 96 px high and grows with its
  text; `richtext-editor.tsx` renders the toolbar and the area in one wrapper, inside the field's card.
  A field shows in a document's Drawer, in a stacked modal and on the document page, which is a route
  page in the dashboard's shell and no dialog (`src/admin/cms/document-drawer-form/`,
  `src/admin/components/stacked-modal-shell/`, `src/admin/cms/document-edit-form/` through
  `src/admin/routes/cms/[slug]/[collection]/[id]/page.tsx`).
- `@medusajs/ui` 4.2.14 `Popover` and `DropdownMenu` - the link popover and the block type menu - render
  their content in a Portal with no `z-*` class; `@radix-ui/react-popper` `dist/index.mjs:134-148` copies
  the content's computed `z-index` to its wrapper, so a `className` with a `z-*` class lifts it. The
  dashboard's own full-window layers use `fixed inset-0 z-50`.
- `node_modules/@medusajs/dashboard/dist` and `@medusajs/ui/dist` hold `fixed inset-0`, `z-50`,
  `bg-ui-bg-base`, `max-w-[720px]` and `mx-auto`, and no `overscroll-*` class, so a class of that kind
  is never generated in a host's Admin
  ([lesson](../../../lessons/the-admin-styles-no-class-only-the-plugin-uses.md)).
- `@medusajs/ui` 4.2.14 `dist/esm/components/drawer/drawer.js` - the Drawer's content is `fixed`, at
  most 560 px wide, and slides in with `slide-in-from-right-1/2`, a `transform` that lasts while the
  animation runs. A `fixed` element is placed against the viewport unless an ancestor has a
  `transform`, a `filter` or `contain`.
- `@radix-ui/react-use-escape-keydown` - a Radix dialog, the Drawer and the FocusModal among them,
  listens to Escape on the document in the capture phase, so a handler inside the dialog cannot stop
  Escape from closing it.
- `@medusajs/icons` 2.22.7 has `arrows-pointing-out` and `arrows-reduce-diagonal`.
- `lexical` 0.53.0 `dist/Lexical.dev.js:145-162` - the format bits: bold 1, italic 2, strikethrough 4,
  underline 8, code 16, subscript 32, superscript 64, highlight 128, lowercase 256, uppercase 512,
  capitalize 1024.
- `@lexical/extension` 0.53.0 `dist/HorizontalRuleExtension.d.ts` - `HorizontalRuleExtension`,
  `INSERT_HORIZONTAL_RULE_COMMAND` and the `horizontalrule` node; the package is a `devDependencies`
  entry of the plugin today (P1d.1), which a host does not install. `@lexical/react` 0.53.0
  `dist/LexicalHorizontalRuleNode.d.ts` holds a second `HorizontalRuleNode` of the same type.
- `@lexical/list` 0.53.0 - `CheckListExtension` and `INSERT_CHECK_LIST_COMMAND`; a checklist is a
  `list` of `listType: "check"`, each `listitem` carrying `checked`.
- `@lexical/markdown` 0.53.0, installed through `@lexical/react` and not declared by the plugin -
  `registerMarkdownShortcuts(editor, transformers)` and the transformers, and no extension. Its `LINK`
  transformer calls `$createLinkNode` directly (`dist/LexicalMarkdown.dev.js:1286`), past
  `LinkExtension`'s `validateUrl`; its `HEADING` transformer makes `h1` to `h6` from `#` to `######`.
- `@lexical/code` is not installed; `@lexical/code-core` is, through `@lexical/markdown`, and calls
  itself "a transitional package for internal use".
- The [Lexical playground](https://playground.lexical.dev/) is a demo, not a package: its toolbar, menus
  and dialogs, and nodes such as images, polls, Excalidraw drawings, sticky notes and equations, live in
  its own source (`packages/lexical-playground/` of `facebook/lexical`). A published package gives a
  node and its commands; the controls are the plugin's to build.
- [sub-storefront-rendering](./2026-11-29-sub-storefront-rendering.md), ended, released in 0.1.3 - the format
  grows only by addition, each new node type or format bit with a feature. Its render tree names the
  node types and the marks it renders, `bold` and `italic` among the marks only, and turns a `list` whose
  `listType` is neither `bullet` nor `number` into `kind: "unknown"`; a host that renders by hand reads
  the table in `docs/rendering-rich-text.md`.
- Payload `packages/richtext-lexical/src/lexical/config/server/default.ts` (`main`, read 2026-11-29) -
  `defaultEditorFeatures` holds, in order, bold, italic, underline, strikethrough, subscript,
  superscript, inline code, paragraph, heading, align, indent, both lists, checklist, link,
  relationship, blockquote, upload, horizontal rule and `InlineToolbarFeature`.
  `features/format/inlineCode/feature.server.ts` declares `key: 'inlineCode'`
  (`InlineCodeFeature`), `features/lists/checklist/server/index.ts` `key: 'checklist'`
  (`ChecklistFeature`); the other keys are in `.ai/specs/references/local/payload-4-beta-7-analysis.md`.

## Target Behavior

- `fields: { body: { type: "richtext", label: "Body" } }` on a `text` column gives a Lexical editor with
  a toolbar of the field's features; no model change.
- With no `richText` in the config, a field gets every built-in feature, headings `h2` to `h4` and
  links by the default link policy. `richText.features` sets those defaults for every `richtext` field,
  and a field's own `features` replaces them. Heading sizes and a link policy are props of their
  features, `HeadingFeature({ enabledHeadingSizes })` and `LinkFeature({ linkPolicy })`. The config's
  `linkPolicy` is the `url` fields' only.
- `features` on a field is a list, which replaces the defaults, or a function of the defaults, which
  the registry runs once at start; the Admin's projection carries the resulting list.
- The Admin API and the store API return the document as an object; a write takes it as one; the column
  holds its JSON string.
- A save is refused at the field's path when the document does not parse, holds a node or a format of a
  feature the field does not have, a heading level outside its `enabledHeadingSizes`, a link its link policy refuses,
  or inline CSS.
- An empty editor saves `null`, so a schema that refuses `null` makes the field required.
- A column that held plain text before `richtext` was set reads as one paragraph per line.
- A version snapshot holds the document as an object; a restore writes it back as a string; a save that
  changes nothing in the text leaves it out of `changed_fields`.
- A paste keeps only what the field's features allow; the rest of its formatting is dropped.
- **Phase 3.** A button in the toolbar opens the editor over the whole Admin and closes it again, with
  the text, the selection and the history kept. Typing `## `, `- `, `1. ` or `> ` at the start of a
  block, or `**text**`, applies the field's own heading, list, quote or format, and nothing the field
  lacks. A field given the new features offers underline, strikethrough, inline code, subscript,
  superscript, a horizontal rule and a checklist; a save is checked against them as against the rest.

## Proposed Solution

### Features

A **feature** is a named part of the editor and of the check: the toolbar's controls, the Lexical nodes
it adds, and what the server accepts of them. A factory builds each one, with its props, and its
definition in `src/shared/rich-text/features/` holds what the check and the editor read. The built-in
features:

| Factory | Key | Toolbar | What it allows in a document |
|---|---|---|---|
| `BoldFeature()` | `bold` | **B** | bit 1 of a `text` node's `format` |
| `ItalicFeature()` | `italic` | *I* | bit 2 |
| `StrikethroughFeature()` | `strikethrough` | a format button | bit 4 |
| `UnderlineFeature()` | `underline` | a format button | bit 8 |
| `InlineCodeFeature()` | `inlineCode` | a format button | bit 16 |
| `SubscriptFeature()` | `subscript` | a format button | bit 32, never with bit 64 |
| `SuperscriptFeature()` | `superscript` | a format button | bit 64, never with bit 32 |
| `HeadingFeature({ enabledHeadingSizes })` | `heading` | the block type menu | `heading` nodes whose `tag` is in `enabledHeadingSizes`, all six levels when it is left out |
| `UnorderedListFeature()` | `unorderedList` | a bulleted list button | `list` with `listType` `bullet`, and its `listitem`s |
| `OrderedListFeature()` | `orderedList` | a numbered list button | `list` with `listType` `number`, and its `listitem`s |
| `BlockquoteFeature()` | `blockquote` | the block type menu | `quote` |
| `LinkFeature({ linkPolicy })` | `link` | a link button and a URL popover | `link` and `autolink`, whose `url` the feature's link policy allows |

The bits are Lexical's (`lexical` 0.53.0 `LexicalConstants.ts`), and each format feature names its
Lexical format in `textFormat`, which the editor's selection state and format guard read.
`DEFAULT_FEATURES` holds every feature, headings `h2` to `h4`, and links by the default link
policy.

Always allowed: `root`, `paragraph`, `text` and `linebreak`. A `text` node's `style` must be empty, and
its `format` may hold only the bits of the field's features; a `link`'s `target` may be `_blank` or
`null`, its `rel` is not read, and the storefront sets its own. Every other node type is refused, so a
pasted table or image never reaches the column.

Every element node carries `format`, its alignment, and `indent` (`lexical` 0.53.0
`dist/nodes/LexicalElementNode.d.ts`, `SerializedElementNode`): `format` must be empty, as no feature
aligns text, and `indent` must be 0 outside a `listitem`, whose indent nests a list. A paragraph also
carries `textFormat` and `textStyle`, the format of the text typed next
(`dist/nodes/LexicalParagraphNode.d.ts`): `textStyle` must be empty and `textFormat` hold only the bits
of the field's features, as a `text` node's `format` does. `direction` is not read.

A node sits only where its parent may hold it: the root holds `paragraph`, `heading`, `quote` and
`list`; those hold `text`, `linebreak`, `link` and `autolink`, a `list` holds `listitem`s, a `listitem`
inline nodes and a nested `list`, and a link holds `text` and `linebreak`. The editor never writes
anything else, and a storefront's renderer may rely on it.

A link's URL is checked by the link policy of main spec D36, through the same function as a `url`
field: a relative URL starts with `/`, `#` or `?`; `//host`, a space, a control character and a scheme
outside the policy, `javascript:` included, are refused. A text node holding a control character other
than tab or line feed is refused too (D36).

### Config

```ts
richText: {
  // the built-in features, with links to https and mailto only
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(({ key }) => key !== "link"),
    LinkFeature({ linkPolicy: { protocols: ["https", "mailto"] } }),
  ],
},
// main spec D36, for `url` fields only
linkPolicy: { protocols: ["http", "https", "mailto", "tel"], relative: true },
// a field: a list replaces the config's features
lead: {
  type: "richtext",
  label: "Lead",
  features: [BoldFeature(), ItalicFeature(), LinkFeature()],
},
// a field: the config's features, with two heading levels
body: {
  type: "richtext",
  label: "Body",
  features: ({ rootFeatures }) => [
    ...rootFeatures.filter(({ key }) => key !== "heading"),
    HeadingFeature({ enabledHeadingSizes: ["h2", "h3"] }),
  ],
},
```

- A field's editor actions, such as the Markdown view, sit under `admin.actions`, and every field's
  default under `richText.admin.actions` (Markdown view).
- The registry resolves each `richtext` field once, at start. A field takes its own `features`, else
  the config's `richText.features`, else `DEFAULT_FEATURES`.
- `features` is a list or a function. A list replaces what the field would fall back to. A function
  gets a copy of `{ defaultFeatures }` in the config and of `{ defaultFeatures, rootFeatures }` on a
  field, `rootFeatures` being the config's. Every list is typed `readonly`, so a function builds a new
  one. Of two features with one key, the last wins.
- The registry refuses a value that is not one of the plugin's features, props that are not an
  object, `enabledHeadingSizes` that is not a list of `h1` to `h6`, and a `features` function that
  throws or returns anything but a list. The link policy's own refusals are `sub-input-safety`'s.
- It refuses `richtext` on a column that is not `text`, on a `searchable` column, as a slug's `from`,
  as `useAsTitle`, in `defaultColumns`, and in a layout's component node: a component edits plain
  values, and a document is not one. `filterable` (Phase 2b of `sub-collections-and-documents`) refuses
  it when it is built.

### Value

Pure functions in `src/shared/rich-text/`, which import no Lexical, so the server checks a document as
plain JSON and the Admin runs the same check:

- **`parseDocument(value)`** turns a stored text, a document object or `null` into a document or
  `null`; a text that is not a document, because the column held plain text, becomes one paragraph per
  line.
- **`validateDocument(document, settings)`** answers `{ path, message }` errors against the field's
  resolved features, `settings.features`, and the rules above.
- **`isDocumentEmpty(document)`** is true for a document without text: what an empty editor saves.
- **`formatPlainText(document)`** gives the text without formatting, one line per block, for a rollback
  script and for a later search or excerpt.

**Where the value changes form.** Inside the workflows a `richtext` value stays the column's text, so
the compensation of `updateCmsDocumentContentStep` writes back exactly what it read. It turns into a
document at the edges only:

- **Write:** the body holds a document; `buildDocumentSchema` checks it (`validateDocument`, empty as
  `null`), and `prepareDocumentWrite` writes `JSON.stringify(document)`, or `null` for an empty one,
  through `normalizeRichText` (`src/lib/document/`), which the versions share.
- **Validation of an edit:** `validateCmsDocumentStep` checks a body over the stored values of the
  fields it leaves out; a stored `richtext` value is parsed first, so a partial save passes.
- **Admin read:** `completeAdminDocumentRead` parses each `richtext` value at any depth, in the row and
  in the latest version's snapshot, through `parseRichTextValues`. The read placement (`ReadPlacement`,
  renamed from `MediaPlacement`) carries each model's `richtext` fields under `richTextFields`, beside
  its media `fields`, which the media read keeps to itself.
- **Store read:** `prepare-cms-store-documents` (`sub-collections-and-documents` 1h) parses them the same
  way.
- **Versions:** `prepareCmsVersionSnapshotStep` turns each `richtext` value of the snapshot and of
  `previous` through `normalizeRichText` before it stores and compares them, as `previous` is a snapshot
  or a stored row; an empty document is `null` there as in the column. A restore sends the snapshot's
  document as a body does.
- **Field schemas:** a field's `serverValidation` and `serverPublishValidation` get the document object,
  or `null`, as every other field gets its value.
- **Host components:** `useDocumentValue` gives the document object under the field's name.

### Admin

- **Toolkit:** a `richtext` input in `src/admin/components/manager-form-fields/fields/richtext-field/`
  holds Lexical and the toolbar, and imports nothing of the CMS: it gets the field's resolved
  `features`, each with its props, such as a heading's sizes and a link's policy, from
  `ManagerFormFieldConfig.richText`, typed by `RichTextSettings` of `src/shared/`, which the toolkit
  may import (AGENTS.md).
  `RichTextField` loads `richtext-editor/`, the only folder importing Lexical, through a
  module-level `React.lazy`, so a page without a `richtext` field loads no Lexical; a lint rule refuses
  a static import of Lexical or of the editor anywhere else in `src/`. It registers **every** built-in node, so a stored document always loads, shows only the
  field's features in its toolbar, and on a paste drops the formats and nodes the field does not allow.
- **Lexical's API:** the editor is built from extensions - a root extension per field, created once
  when the field mounts, with `RichTextExtension`, `HistoryExtension` and, in 1d, the extensions of the
  field's features - under `LexicalExtensionComposer`; no deprecated or legacy part of `@lexical/react`.
- **Features in the editor:** the editor's root extension always holds `ListExtension` and
  `LinkExtension`, so a stored list or link can be removed whatever the field allows; what is added is
  decided by the field's features - `LinkExtension`'s `validateUrl` makes a link only with `link` and a
  URL the link policy allows, and a format guard extension stops a text format (by the `textFormat` of
  each format feature, whose bit the server checks), a list or an alignment the field lacks, unless the
  command removes it. The block type menu offers only the field's block types.
- **Disabled:** the editor is built once per mounted field, read-only when the field is disabled.
  `EditablePlugin` follows a `disabled` that changes later, so the text and the toolbar change
  together.
- **Toolbar:** `Toolbar` knows no control itself; it renders, in order, every `ToolbarControl` it is
  given - a name, `isShown(settings, selection)` and a component taking `ToolbarControlProps`
  (settings, selection, disabled). `TOOLBAR_CONTROLS` lists the built-in ones: history, block type,
  text formats (one table entry per format), lists, link. A control shows when the field has one of its
  features or the selection holds what it sets, so a stored document can be cleaned up. A new feature's
  controls join as one more entry; a host's own feature (Phase 3) adds its entry and its extensions.
  3i turns `ToolbarControl` into `EditorItem`, for the toolbar and the "Actions" menu (Markdown view).
- **Files:** `richtext-field/` holds the field (`richtext-field.tsx`, the lazy entry), its placeholder
  (`editor-placeholder.tsx`), `constants.ts` with the editor's height, and the editor's folder,
  `richtext-editor/`, which `RichTextField` loads lazily through its `index.ts`. Only that folder imports
  Lexical, so Lexical stays in its chunk. Under `richtext-editor/`:
  - `richtext-editor.tsx`, the editor, and `editable-plugin.tsx`, which follows a later `disabled`
  - `types.ts`, the full-screen state's type
  - `constants.ts`: `EDITOR_THEME`, the classes of what the editor renders, `EDITOR_STYLES`, the rules
    of the plugin's own classes where the dashboard holds none (italic, underline with strikethrough,
    the lists' markers and the last paragraph's margin,
    [lesson](../../../lessons/the-admin-styles-no-class-only-the-plugin-uses.md)), and
    `HISTORY_MAX_DEPTH`
  - `extensions/`, the root extension and the guard
  - `hooks/`, the full-screen state, Escape and focus loop, and `utils/`, their helpers and the editor's
    `onError`
  - `toolbar/`, the toolbar's folder: `toolbar.tsx` with its `index.ts`, its controls as components,
    `toolbar-controls.ts`, the list of controls, `constants.ts`, its text formats, `types.ts`, the
    selection state's and the controls' types, `hooks/`, the selection state, and `utils/`, the text
    formats and the block type options. The block type menu and the link popover have folders of their
    own with their parts: the block type change, and the Cmd+K shortcut and the link selection's restore
    (AGENTS.md, one component per `.tsx`)
- **CMS:** `build-field-config.ts` maps a `richtext` field's resolved features into that config.
- A document saved before a field lost a feature still loads; its save is refused at the field's path,
  naming the formatting, until the editor removes it.
- The version view writes a `richtext` value as `formatPlainText`, shortened.

### Phase 3 - the editor's next additions

#### Full-screen mode (3a)

- **Control:** `FullScreenButton`, the last entry of `TOOLBAR_CONTROLS`, always shown, also in a
  disabled field, which can be read at full size. `arrows-pointing-out` opens full screen,
  `arrows-reduce-diagonal` closes it. The button's accessible name says what a press does in each state,
  so it carries no `aria-pressed`: WAI-ARIA keeps a toggle's name fixed, and a pressed state beside a
  changing name reads as "Close full screen, pressed" (review, 2026-12-01). Until 3j it is no feature.
  3j makes it the `fullScreen` feature ("Editor features (3j)").
- **State:** `useFullScreenState` holds whether the editor is full screen, with its Escape and Tab
  handling, and `richtext-editor.tsx` hands it to the button through a context of the editor's own, so
  `ToolbarControlProps` stays as it is.
- **Layout:** the editor's own wrapper changes its classes only, from the card to
  `fixed inset-0 z-50` over the whole Admin, with `bg-ui-bg-base`. The element stays where it is in the
  tree, so the editor is not rebuilt and keeps its text, selection and history. In full screen the
  field's label sits in a row of its own above the toolbar, and the editable area fills the rest and
  scrolls, its text in a `max-w-[720px] mx-auto` column. The label is a conditional child in a slot of
  its own (`{isFullScreen && ...}`), so the toolbar and `ContentEditable` keep their positions and React
  does not remount them. `overscroll-behavior: contain` is an inline `style`, as no `overscroll-*` class
  reaches a host's Admin.
- **Popovers above the layer:** `z-50` covers the dashboard's shell on the document page, where no
  dialog holds the form. The link popover's and the block type menu's content then take `z-50` too,
  through their `className`, always: Radix copies it to the Portal's wrapper, which comes later in the
  DOM and so paints above the layer at the same `z-index`. Inside a Drawer or a stacked modal the order
  of the DOM already does it.
- **Escape** closes full screen and nothing else. A Radix dialog closes on Escape from a listener on
  the document in the capture phase, so while full screen the editor listens on `window` in the capture
  phase, which runs first, and stops the event when the focus is inside its wrapper. Focus inside a
  popover, such as the link popover, lets Escape through, so the popover closes first.
- **Focus:** opening full screen keeps the focus in the editor; closing it moves the focus back to the
  button. While full screen, the wrapper is a modal dialog (`role="dialog"`, `aria-modal`, named after
  the field's label), and Tab and Shift+Tab loop over its enabled buttons and its editable area, so the
  focus never reaches the page under the layer (review, 2026-12-01). A popover renders in a portal and
  keeps its own Tab order. An Escape that ends an input method's composition does not close full
  screen.

#### Markdown shortcuts (3b)

- An extension of the plugin, `MarkdownShortcutsExtension`, registers `registerMarkdownShortcuts` of
  `@lexical/markdown` with transformers built from the field's features: a heading transformer of the
  plugin's own that matches only the field's levels, as Lexical's `HEADING` makes `h1` to `h6`; the list,
  quote and checklist transformers; and a text format transformer per format the field has.
- The transformer list is what the field allows, as the toolbar is: a field without `blockquote` turns
  `> ` into nothing.
- `[text](url)` is not a shortcut: Lexical's `LINK` transformer makes a link past `validateUrl`, so a
  link is made through the popover only.

#### Markdown view (3i)

The Lexical playground's `ActionsPlugin` (v0.53.0) turns the document into Markdown inside a `CodeNode`
and reads it back when the editor leaves Markdown, with every transformer it has. The format refuses a
code block, and a save in the middle would store one, so this editor shows a text area instead and keeps
the document current at each change (Settled, 2026-12-02).

**The view in the config.** 3i built the view as the first action, under `admin.actions`. 3m makes it
the feature `markdownView` and removes the actions ("The Markdown view as a feature (3m)").

**Editor items.** The toolbar and the menu take one kind of entry, so a later control or action, the
plugin's or a host's, joins as one entry (Settled, 2026-12-02). `ToolbarControl` becomes `EditorItem`:

```ts
type EditorView = "richText" | "markdown"

type EditorItem = {
  /** Unique among the editor's items. */
  key: string
  /** Where it shows: the toolbar, or the "Actions" menu. */
  placement: "toolbar" | "actions"
  /** The views it works in. In any other view it shows disabled. Default: ["richText"]. */
  views?: EditorView[]
  /** Whether it works in a disabled field: in every view, or in the views listed. Default: false. */
  readOnly?: boolean | EditorView[]
  /** A feature's item: whether it shows in a field without the feature, the selection holding what it sets. */
  isInSelection?: (selection: SelectionState) => boolean
  /** An item of the core: whether it shows for the field, the selection and the view. Default: always. */
  isShown?: (context: EditorItemContext) => boolean
  Component: ComponentType<EditorItemProps>
}
```

- `EditorItemContext` holds the field's settings, the selection and the view. `EditorItemProps` adds
  `disabled`.
- `EDITOR_ITEMS` lists the built-in items in their order: undo and redo, the block type menu, the text
  formats, the lists, the link, full screen, then the Markdown view's menu item. Their keys are
  camelCase, as the config's keys are, and an action's item takes its action's key.
- The toolbar renders the shown items of `placement: "toolbar"`, and the menu those of `"actions"`.
  Both work out `disabled` in one place: an item is disabled when the view is not among its `views`, or
  when the field is disabled and the item is not `readOnly` in the view. No control knows the Markdown
  view, so a rich text control shows disabled in it without a change of its own.
- Full screen declares both views and `readOnly`, and takes the `disabled` it is given. The toolbar
  ends with the "Actions" menu, which holds the shown items of `placement: "actions"` and shows when
  one of them does. Its trigger is disabled when every item in it is.
- A feature's item shows when the field has the feature. A format's, a list's and the link's also
  show when the selection holds what they set, so a stored document can be cleaned up.
- A host registers its own `EditorItem` in its Admin in 3g and names it in its config, as a hook in
  `options` is named (D33). 3i builds the type and the list only.
- A second view, such as HTML source, adds one member to `EditorView` and one component in place of
  the editable area.

**The view:**

- **Control:** `MarkdownViewMenuItem`, `placement: "actions"`, works in both views, and read-only in the
  Markdown view. It reads "Edit as Markdown", and "Edit as rich text" in the view, so the way back works
  in a field turned disabled with the view open too.
- **The menu** is built from `DropdownMenu` of `@medusajs/ui`, not from `ActionMenu` of
  `@medusajs/dashboard/components`, which `codee-medusa-admin-dashboard` otherwise asks for.
  `ActionMenu` takes no `className` for its content (`@medusajs/dashboard` `dist/components.js:1409`), so
  its menu could not take `z-50` and would show under the full-screen layer on the document page (Risks).
  It also gives the focus back to its trigger, while leaving the view moves the focus to the editable
  area. The trigger is an `IconButton` with `EllipsisHorizontal`, the icon `ActionMenu` draws, named
  "Actions", as `ToolbarButton` hands a Radix trigger none of its handlers. The content takes `z-50`, and its `onCloseAutoFocus` prevents the default, as the block
  type menu's does.
- **Transformers:** two lists. `MARKDOWN_EXPORT_TRANSFORMERS` writes every node and format the editor
  loads: headings, the quote, both lists, bold, italic, strikethrough, inline code, and `LINK`.
  `listMarkdownViewTransformers(features)` reads back only the field's own, the transformers of
  `listMarkdownTransformers` with `LINK` when the field has `link`. So something the field lacks is
  written as Markdown and read back as that text.
- **The conversion** runs in two functions of `markdown-view/utils/`:
  - `formatMarkdown(editor)` writes the document with the export list and changes nothing.
  - `applyMarkdown(editor, markdown, features, historyTag)` reads a text into the document with the
    field's list. Opening the view writes the document with `formatMarkdown` and reads it straight back
    with `HISTORY_PUSH_TAG`, which gives the visit its own history entry. Each change is read back with
    `HISTORY_MERGE_TAG`, which merges it into that entry.
  - `applyMarkdown` ends with `$setSelection(null)`. `$convertFromMarkdownString` selects the root's start when the
    editor holds a selection (`@lexical/markdown` `src/index.ts:80-82`). That would move the browser's
    selection into the hidden editable area and could take the focus from the text area.
- **The form:** `OnChangePlugin` hands each document to the form, as it does for typing, so a save in
  the view stores the same as one in rich text. An empty text area makes an empty document, which the
  field stores as `null`.
- **Links:** `[text](url)` makes a link in a field with `link`, without the popover's check. A save with
  a URL outside the link policy answers 400 at the field's path (Settled).
- **Leaving the view** converts nothing, as the document is already current, and moves the focus to the
  editable area. The view is not remembered: a reload opens rich text.
- **State:** `useEditorViewState` holds the text area's text, `null` in rich text, and the view it
  makes. `richtext-editor.tsx` provides it through `EditorViewContext`, as it provides full screen. The
  state holds no Lexical call, as `RichTextEditor` runs its hooks outside the editor's composer: the
  Markdown view's item calls `formatMarkdown` and `applyMarkdown`, and the text area calls `applyMarkdown`. The text area
  takes the focus when it mounts and gives it to the editable area when it unmounts.
- **Layout:**
  - The text area takes the place of `ContentEditable` inside the anchor, in the card and in the
    full-screen column. It takes `px-3 py-2` and the editable area's text classes, as no drag handle
    needs room on its left.
  - Its height follows its text: it is set from its `scrollHeight` at each change, from
    `EDITOR_MIN_HEIGHT` up.
  - It is `readOnly` while the field is disabled, which a field can become with the view open.
  - `ContentEditable` stays mounted with `hidden`, so React keeps the editor. The attributes of
    `Form.Control` and `onBlur` go to whichever of the two shows. The drag handle does not render in
    the view.
- **Full screen:** `FOCUSABLE_SELECTOR` gains `textarea:not([disabled])`, so Tab loops through the text
  area. Escape in the text area closes full screen, as the focus is inside the wrapper.

#### Editor features (3j)

Three parts of the editor become features (Settled, 2026-12-02, after the review of 3i):

| Feature | Factory | What it adds |
|---|---|---|
| `markdownShortcuts` | `MarkdownShortcutsFeature()` | the Markdown shortcuts and pasted Markdown, within the field's other features |
| `fullScreen` | `FullScreenFeature()` | the full-screen button, in a disabled field too |
| `dragHandle` | `DragHandleFeature()` | the drag handle beside each top-level block |

- **Definitions:** each has `nodeTypes: []` and no `formatBit`, so `validateDocument` finds nothing it
  owns and checks nothing for it. A field holding only these takes plain paragraphs.
- **Defaults:** the three join `DEFAULT_FEATURES` after `link`.
- **The editor reads them:** `buildFieldEditorExtension` adds `MarkdownShortcutsExtension` and
  `MarkdownPasteExtension` only with `markdownShortcuts`. The full-screen item shows only with
  `fullScreen`. `RichTextEditor` renders `DragHandle`, and the room on the editable area's left, only
  with `dragHandle`.
- **Contract:** `RichTextFeatureKey` grows by three keys, a `patch` changeset as 3c's was. A host's
  exhaustive `switch` over it fails its typecheck until it handles them. A field with a list of its own
  loses the three until the host adds them, which the changeset states under "Behaviour changes".

#### Editor feature registry (3l)

`FEATURE_DEFINITIONS` holds one entry per feature for the server. The Admin has no counterpart: the
editor reads a field's features in about ten files, and a feature such as the lists is known to the
toolbar's list, its buttons, the guard and the Markdown shortcuts apart. 3l gives the Admin one entry
per feature (Settled, 2026-12-03).

```ts
type EditorFeatureContext<TKey extends RichTextFeatureKey> = {
  /** The feature's own options, as the registry resolved them. */
  props: ResolvedRichTextFeatureProps[TKey]
  /** The field's features. */
  settings: RichTextSettings
}

/** What a feature's extensions read: its context, and the Markdown of the field's features. */
type EditorFeatureExtensionContext<TKey extends RichTextFeatureKey> =
  EditorFeatureContext<TKey> & { markdown: Transformer[] }

type EditorFeature<TKey extends RichTextFeatureKey> = {
  key: TKey

  // Applied for every registered feature, in any field, so a stored document loads, shows and can be
  // cleaned up.
  /** Nodes the editor registers, as `AutoLinkNode` for the link. */
  nodes?: Klass<LexicalNode>[]
  /** Theme classes, merged into the editor's theme. */
  theme?: EditorThemeClasses
  /** CSS rules of the plugin's own classes, where the dashboard holds none. */
  styles?: string[]
  /** Toolbar items, each in a group the toolbar separates, shown in a field with the feature or where
   * their `isInSelection` holds. */
  items?: EditorItem[]
  /** Commands the guard refuses in a field without the feature, as `INSERT_ORDERED_LIST_COMMAND`. */
  refusedCommands?: AnyLexicalCommand[]

  // Applied only in a field with the feature.
  /** Lexical extensions, merged into the core's by `configExtension`. */
  extensions?: (context: EditorFeatureExtensionContext<TKey>) => AnyLexicalExtensionArgument[]
  /** The block types it adds to the block type menu, from its options. */
  blockTypes?: (props: ResolvedRichTextFeatureProps[TKey]) => RichTextBlockType[]
  /** The Markdown it reads. */
  markdownTransformers?: (context: EditorFeatureContext<TKey>) => Transformer[]
  /** React plugins the editor renders beside the editable area, as the drag handle. */
  plugins?: ComponentType<EditorPluginProps>[]
  /** Classes the editable area takes, as the drag handle's room. */
  editableClassName?: string
}
```

- **The registry** is `EDITOR_FEATURES: { [TKey in RichTextFeatureKey]: EditorFeature<TKey> }`, in
  `richtext-editor/features/`, so a new key fails the typecheck until it has an entry, as
  `FEATURE_DEFINITIONS` does. Each feature sits in a folder of its own there, with its items and
  extensions: `bold/` to `superscript/` built from one text format factory, `heading/`, `list/` for both
  lists, `blockquote/`, `link/`, `markdown-shortcuts/`, `full-screen/`, `drag-handle/`.
- **Actions** get the same shape in `EDITOR_ACTIONS: { [TKey in RichTextActionKey]: EditorAction<TKey> }`,
  with items of `placement: "actions"`.
- **Two kinds of parts** (Settled, 2026-12-03). `nodes`, `theme`, `styles`, `items` and
  `refusedCommands` count for every feature in the registry, in any field: a stored checklist in a field
  without checklists still loads, shows its box, and offers the button that removes it. `extensions`,
  `blockTypes`, `markdownTransformers`, `plugins` and `editableClassName` count only in a field with the
  feature. `NODES`, `EDITOR_THEME` and `EDITOR_STYLES` give way to what the features bring, merged:
  the core keeps the paragraph's classes and the last paragraph's margin.
- **The guard** keeps two rules of its own, a text format by the feature definitions' `textFormat`, and
  no alignment. It refuses the `refusedCommands` of every feature the field lacks, so the lists' two
  commands leave its code and 3d's insert commands join as two entries.
- **Full screen** is the one feature that does not bring all of itself: its layer, Escape and Tab loop
  stay in the editor's core, as they lay the whole wrapper over the Admin, and the `fullScreen` feature
  brings the button only (Settled, 2026-12-03).
- **The core:** `buildFieldEditorExtension` keeps `RichTextExtension`, `HistoryExtension`,
  `ListExtension`, `LinkExtension` with `validateUrl: () => false`, and the guard, then adds the
  extensions of the field's features. Lexical merges an extension's configs before it builds the
  editor (`configExtension`, `lexical` 0.53.0), so the link feature's `validateUrl` replaces the core's
  in a field with links. The first step's test confirms the order.
- **Markdown:** each feature brings its transformers: a heading its levels, a list its marker, bold
  with italic its `***` through `settings`. `markdownShortcuts` takes the field's Markdown but its
  text-match transformers, as `LINK` makes a link past the link policy. The Markdown view reads back the
  field's Markdown, and writes with every feature's transformers, whatever the field allows. `list-markdown-transformers.ts`, `listMarkdownViewTransformers` and
  `MARKDOWN_EXPORT_TRANSFORMERS` give way to them.
- **The toolbar** renders, in the registry's order, the history, then the items of every feature,
  then the "Actions" menu, whatever the field's order of its features. `listEditorItems(context)` shows a
  feature's item in a field with the feature or where its `isInSelection` holds, and an action's item
  in a field that turned the action on, so no item asks for its own feature. An item's `group` takes the place of one component per group: each text
  format, each list and the link is an item of its own, and the toolbar draws a separator between two
  groups. The items of every feature are gathered, not only the field's, as an item shows when the
  selection holds what it sets, so a stored document can be cleaned up. The block type menu stays one
  item of the core and offers the `blockTypes` of the field's features.
- **The editor** renders the `plugins` of the field's features and joins their `editableClassName`.
  No code outside `features/` calls `findFeature`.
- Nothing changes for a host or an editor: the same toolbar, shortcuts, view and handle.
- **As built** (2026-12-03):
  - `features/` reads the editor's lower parts and nothing reads it back but the core. `ToolbarButton`
    moved to `richtext-editor/toolbar-button/`, and the item, selection, block type and text format
    types to `richtext-editor/types/`, so a feature's button imports no part of `toolbar/`.
    `listEditorItems()` sits in `toolbar/utils/`, the Markdown view action in
    `features/markdown-view-action/`, and `MarkdownView` takes the transformers as a prop.
  - A text format's and a list's item bind their one component, `TextFormatButton` or `ListButton`, to
    their format or list through `createElement` in the entry's `.ts` file, as `EditorItemProps` names
    no item.
  - The Markdown view writes with every feature at `WIDEST_FEATURE_PROPS`, a typed map of each key's
    widest options in `features/constants/`, so a new key fails the typecheck there too.
  - A refused command is an `AnyLexicalCommand`, as `LexicalCommand<void>` is no
    `LexicalCommand<unknown>`.
  - Jest compiles `.tsx` too, through `@swc/jest` with the automatic React runtime, as a test of the
    registry imports its components. The toolbar tests no longer stand in for each component folder.
  - After the review (2026-12-03): the field's parts are read in the registry's order, so the block
    type menu offers headings before a quote whatever the field's order, as before 3l. A transformer is
    a plain `Transformer`: `typed` and `read` give way to one list, from which `markdownShortcuts`
    leaves out the text-match ones. An item no longer asks for its feature: `isInSelection` replaces a
    feature item's `isShown`, and `Toolbar` lists its items itself, with no `items` prop.

#### The Markdown view as a feature (3m)

A field has one list, `features` (Settled, 2026-12-03, after the review of 3l). The Markdown view joins
it as `markdownView`, and the actions go:

```ts
body: {
  type: "richtext",
  label: "Body",
  // the defaults, with the Markdown view
  features: ({ defaultFeatures }) => [...defaultFeatures, MarkdownViewFeature()],
},
```

- **The feature:** `MarkdownViewFeature()` returns `{ key: "markdownView", props: {} }`. Its definition
  owns no node and no format, as `fullScreen`'s, so the server checks nothing for it (D33, amended
  2026-12-02). It stays out of `DEFAULT_FEATURES`, so no field shows the menu until the host adds it.
- **The editor:** `MARKDOWN_VIEW_EDITOR_FEATURE` in `EDITOR_FEATURES` holds the menu item of 3i, with
  `placement: "actions"`, both views and `readOnly: ["markdown"]`. `listEditorItems` shows it in a field
  with the feature, by the rule every feature's item follows. The "Actions" menu shows while one of its
  items does, as in 3i.
- **What goes:**
  - `admin.actions` of `RichTextConfig` and of a `richtext` field, with `defaultActions` and
    `rootActions`
  - `MarkdownViewAction`, `RichTextAction`, `RichTextActionKey`, `ACTION_KEYS`, `DEFAULT_ACTIONS` and
    `src/shared/rich-text/actions/`
  - `prepareRichTextActions`, and the actions of the prepared field and of the projection
  - `EDITOR_ACTIONS`, `EditorAction`, and `RichTextEditorSettings`, whose place `RichTextSettings`
    takes
- **What stays:** the key `markdownView`, the menu item, the view itself and `ActionsMenu`. The config's
  `actions` of a collection's header (D40) is another key and does not change.
- Neither the demo's nor the first host's config sets `admin.actions`.

#### Rich text docs (3k)

`docs/rich-text.md` takes the rich text section of `docs/fields.md`, which keeps a short paragraph and a
link. The page reads in this order:

1. What the field is.
2. Features: one table of every feature, its factory, its default (on or off) and what it adds. Then
   where a field's features come from, when they stop Medusa from starting, links, and how the Markdown
   shortcuts, full screen and the drag handle work.
3. Turning an existing field into rich text.
4. When the server refuses a document.

The Markdown view is a row of the Features table, off by default (3m).

Later, beside the page (user, 2026-12-03), taken over by
[sub-docs-structure](./2026-12-03-sub-docs-structure.md), which settles the open question with a page of
its own, `docs/drafts.md`:

- **The page keeps the name "Rich text"** and may be rebuilt when needed. The editor's four tools sit
  under one heading, "The rich text editor", since the review of 3k.
- **"Collections, drafts and singletons" becomes "Collections"**, in the title of
  `docs/collections.md`, its entry in the README's Documentation list, and the link text in the opening
  of `docs/workflows.md`. A singleton is one option of a collection, so the page describes it as one.
  Drafts are set per collection and are another matter, so the name does not pair them with
  collections. Whether drafts and versions stay a section of that page or get a page of their own is
  open.

#### New features (3c and 3d)

Each joins as one definition in `RICH_TEXT_FEATURE_DEFINITIONS`, with its factory, its toolbar control,
its theme classes. The five formats join `DEFAULT_FEATURES`, and the horizontal rule and the
checklist stay outside it (Settled, 2026-12-01). The keys and factories are Payload's, and a format
feature's definition names Lexical's format in `textFormat`, which the format guard reads instead of
the key.

| Feature | Factory | Toolbar | What it allows in a document |
|---|---|---|---|
| `underline` | `UnderlineFeature()` | a button | bit 8 of a `text` node's `format` |
| `strikethrough` | `StrikethroughFeature()` | a button | bit 4 |
| `inlineCode` | `InlineCodeFeature()` | a button | bit 16, Lexical's `code` |
| `subscript` | `SubscriptFeature()` | a button | bit 32, never with bit 64 |
| `superscript` | `SuperscriptFeature()` | a button | bit 64, never with bit 32 |
| `horizontalRule` | `HorizontalRuleFeature()` | a button that inserts it | `horizontalrule`, a child of the root only, with no children |
| `checklist` | `ChecklistFeature()` | a button beside the list buttons | `list` of `listType: "check"`, its `listitem`s carrying `checked` as a boolean |

- **The editor** registers the nodes of every feature, as it does for lists and links, so a stored
  document always loads: its root extension holds `HorizontalRuleExtension` and `CheckListExtension`
  whatever the field allows. The format guard refuses `INSERT_HORIZONTAL_RULE_COMMAND` and
  `INSERT_CHECK_LIST_COMMAND` in a field without the feature, as it refuses a list.
- **The check:** `validateDocument` refuses a text node holding both bit 32 and bit 64, and `checked` on
  a list item outside a checklist. The rules of where a node sits gain `horizontalrule` at the root.
- **Rendering:** 3c and 3d come after `sub-storefront-rendering` 1c, so the render core and the React
  adapter exist. Each of them carries a step of its own adding its marks or nodes to the render tree,
  their default HTML and React components, and their rows in `docs/rendering-rich-text.md`; the markup follows the
  core's rules in `sub-storefront-rendering`. Until that step, a checklist would render as
  `kind: "unknown"`.
- **Open before the steps of 3d:** how a checklist item shows its box in the Admin, as Lexical's theme
  gives a class only and the playground draws the box in CSS of its own, which no class of the dashboard
  holds ([lesson](../../../lessons/the-admin-styles-no-class-only-the-plugin-uses.md)); and which `HorizontalRuleNode` is registered, `@lexical/extension`'s with its
  extension, never both, as both carry the type `horizontalrule`.

#### What Phase 3 leaves out

- A Notion-like editor's slash menu and "+" button (Settled, 2026-11-29). The drag handle comes in 3h
  (Settled, 2026-12-02).
- Presentation, which the format refuses: font family and size, text and background colour, highlight,
  alignment, the case transforms.
- The playground's own nodes (images, polls, Excalidraw, sticky notes, equations, tweets, Figma), which
  no package ships. An image comes from the media library, as a later sub-phase.
- Tables, embeds and a code block (Settled, 2026-12-01).
- A floating toolbar over a selection (Settled, 2026-12-01).

### Alternatives Considered

- **A `json` column:** cannot be translated (Settled) and breaks D3.
- **HTML, stored or built at a read:** must be sanitised, and gives a storefront no control of the
  structure (D25).
- **Parsing in the read step:** the compensation would write an object back into a text column, and
  `changed_fields` would compare an object with a text.
- **Features as Admin hints under `admin`:** they change what a save accepts, so by D33 they are a data
  rule.
- **The editor's whole Lexical config in the plugin's config:** ties hosts to Lexical's API, and an
  upgrade of Lexical to every host's config.
- **Lexical bundled into the plugin's Admin build:** the bundler leaves every declared package out, so
  bundling would need a package left undeclared, which `plugin:build` resolves against nothing.
- **Full screen in a FocusModal, or through a portal:** a second editor in a modal starts with an empty
  history and selection; a portal moves the editor out of the dialog's focus trap, where a click inside
  it counts as a click outside the dialog.
- **The browser's Fullscreen API (`requestFullscreen`):** only the element shows, so a popover rendered
  in a portal, the link popover among them, is hidden; Escape belongs to the browser.
- **Copying the playground's toolbar and nodes:** code with no package release behind it, which the
  plugin would keep in step with every Lexical upgrade by hand.

## Data Model and Persistence

No model change: any `model.text()` column, `.translatable()` or not. A column already holding text
reads as paragraphs and is stored as a document at the next save.

## Contracts

- **Config:** `Config.richText?: RichTextConfig`, whose `features?` is a `ConfigValue` of
  `RichTextFeature[]` with `{ defaultFeatures }`, beside `Config.linkPolicy` of `sub-input-safety`,
  which is the `url` fields' only. `RichTextField = FieldBase & { type: "richtext"; features?:
  ConfigValue<RichTextFeature[], { defaultFeatures, rootFeatures }> }`. The factories,
  `RichTextFeature`, `RichTextHeading` and `RichTextDocument` are exported from the package root for a
  host's config and storefront types.
- **Projection:** a `richtext` field carries its resolved `features`, each with its props.
- **Admin and store APIs:** the value is `{ root: { type: "root", children: [...] } }` or `null`; the
  `validate` route takes it as a write does.
- **Compatibility:** changing `type: "text"` to `"richtext"` on a live field changes its store value
  from a string to an object, a breaking change for that field's storefront code.
  `docs/store-api.md` states the value is an object. The plugin's renderers, `RichText` and
  `formatHtml`, escape every text and attribute (`docs/rendering-rich-text.md`).
- **Types:** the resolved feature lists are `readonly`: `DEFAULT_FEATURES`,
  `RichTextSettings.features`, and the `defaultFeatures` and `rootFeatures` a `features` function gets.
  A `features` function builds a new list.
- **Phase 3:** the new factories are exported where the built-in ones are, and `RichTextFeatureKey`
  grows by their keys, a `patch` changeset each, as an additive change below 1.0 is (AGENTS.md, "Plugin
  Contract"). A field that uses the defaults shows the five formats' buttons after the upgrade, which
  the changeset of 3c states. No stored document and no store value changes until an editor applies a
  format, and a renderer that ignores a format bit shows the text unstyled. The rule and the checklist
  stay outside the defaults, so no field gains them unasked. A host's exhaustive `switch` over
  `RichTextFeatureKey` fails its typecheck until it handles the new keys. The full-screen mode and the
  Markdown shortcuts change no contract.
- **3i:** `MarkdownViewAction`, `RichTextAction` and `RichTextActionKey` are exported where the
  features' factories are. `RichTextConfig` gains `admin.actions`, a `richtext` field's `admin` gains
  `actions`, and the projection's rich text settings gain the resolved actions. The change is additive,
  a `patch` changeset. No action is on by default, so no field changes after the upgrade.
  `EditorItem` is internal until 3g exports it for a host's items.
- **3m:** `MarkdownViewFeature` is exported where the other factories are, and `RichTextFeatureKey` gains
  `markdownView`. `MarkdownViewAction`, `RichTextAction`, `RichTextActionKey` and `admin.actions` are
  removed before any release holds them, so no host breaks. One `patch` changeset describes the
  release's rich text editor, 3b's, 3h's, 3i's and 3j's together, and a host's exhaustive `switch`
  over `RichTextFeatureKey` handles the new key.

## Edge Cases and Failure Scenarios

| Scenario | Expected behavior | Verification |
|---|---|---|
| A value that is not a document, has an unknown node, or a link to another scheme or `//host` | 400 at the field's path | unit test of `validateDocument`; HTTP test |
| A heading in a field without `heading`, a level outside `enabledHeadingSizes`, a format bit no feature of the field adds, inline CSS | 400 at the field's path, naming the formatting | unit test of `validateDocument` |
| An aligned paragraph, an indented paragraph, a paragraph's `textStyle` | 400 at the field's path; a nested list item's indent passes | unit test of `validateDocument` |
| A required field holds an empty editor's document | 400 at the field's path; `null` stored for an optional one | unit test of the schema |
| `richtext` set on a column already holding plain text | read as one paragraph per line; the next save stores a document | unit test of `parseDocument` |
| A save fails after the rich text was written | the compensation writes back the stored text | workflow integration test |
| A save that changes nothing, `previous` a stored row | the field is not in `changed_fields` | step test of the snapshot |
| A stored document uses a feature the field no longer has | it loads; its save is refused until the formatting is removed | Admin walkthrough |
| A paste from a word processor | only the field's features are kept | Admin walkthrough |
| Cmd+U, or Cmd+I in a field without `italic` | nothing changes | unit test of the format guard |
| A stored document holds italic, a heading or a link the field no longer allows | the italic toggles off, the block type menu turns the heading into a paragraph, the link popover removes the link | Admin walkthrough |
| A translation of a rich text field | a JSON string like the base value, applied by Medusa as it is | `sub-cms-translations` |
| Full screen opened and closed while typing | the text, the selection and undo are as before | Admin walkthrough |
| Escape in full screen, in a Drawer | full screen closes; the Drawer stays open | Admin walkthrough |
| Tab from the editable area, Shift+Tab from the first toolbar button, in full screen | the focus moves to the other end of the editor, never under the layer | unit test of `findLoopedFocus`; Admin walkthrough |
| Escape with the link popover open in full screen | the popover closes; full screen stays | Admin walkthrough |
| `### ` in a field whose headings are `h2` only, `> ` in a field without `blockquote` | the text stays as typed | unit test of the shortcut extension |
| A text node with both subscript and superscript, `checked` on a bulleted list's item, a `horizontalrule` inside a list | 400 at the field's path | unit test of `validateDocument` |
| A stored checklist or horizontal rule in a field without the feature | it loads; the save is refused until it is removed | unit test of `validateDocument`; Admin walkthrough |
| The Markdown view opened on text with underline, subscript or superscript | the text stays, unformatted. One Cmd+Z back in rich text restores the formats | headless editor test, Admin walkthrough |
| The Markdown view opened on a heading, bold text or a list the field lacks | it stays as its Markdown in a paragraph, such as `## Title`, which a save accepts | headless editor test |
| `[text](javascript:alert(1))` typed in the Markdown view of a field with `link` | the form holds the link, and the save answers 400 at the field's path | headless editor test, Admin walkthrough |
| A save while the Markdown view is open | the document the Markdown makes is stored, and a reload opens rich text | Admin walkthrough |
| A field with no actions, in its own `admin.actions` or the config's | no "Actions" menu | unit test of `prepareRegistry`, Admin walkthrough |
| `admin.actions` holding a value that is not one of the plugin's actions, or a function that throws | Medusa does not start, naming the field | unit test of `prepareRegistry` |
| The field becomes disabled while the Markdown view is open | the text area turns read-only, and the menu still leads back to rich text | Admin walkthrough |

## Risks, Rollout, and Rollback

| Risk / failure scenario | Severity | Affected area | Mitigation | Residual risk |
|---|---|---|---|---|
| Lexical does not resolve or build in the host's Vite, through yalc or npm | medium | admin | 1a is a probe of the bare editor in the host, before any field | Another editor would need a converter for stored documents |
| Lexical is before 1.0, so a minor version can change the document format | medium | content | Exact versions; the server reads only its listed nodes, without Lexical | An upgrade is tested against stored documents |
| `richtext` turned on for a live field changes its store value | medium | api | Released with the storefront's renderer | A storefront deployed alone breaks on that field |
| A large document with the rest of a page passes 2 MB | low | api | The limit stays | A very long article is split into blocks |
| Without 1e's paste filter, a paste from a word processor brings formatting the field refuses | low | admin | The save answers 400 at the field's path, naming the formatting; the guard lets the editor remove it | The editor cleans a paste up by hand until 1e |
| An ancestor of the editor gets a `transform`, a `filter` or `contain`, so `fixed` is placed against it and full screen fills the Drawer only | medium | admin | The walkthrough of 3a opens full screen in a Drawer, a stacked modal and the document page | A later dashboard release that animates with a lasting `transform` needs the fallback, a FocusModal with a second editor and its history restarted |
| On the document page, a popover in a Portal shows under the full-screen layer's `z-50` | medium | admin | The link popover and the block type menu take `z-50` too (Full-screen mode); the walkthrough checks both on the document page and in a Drawer | A popover a later control adds without `z-50` hides in full screen |
| A new feature reaches a storefront that renders by hand | medium | storefront | A format the renderer ignores leaves the text unstyled; the rule and the checklist stay outside the defaults; `docs/rendering-rich-text.md` lists each format and node | A host that turns a node on updates its renderer, or uses the plugin's |
| Opening the Markdown view drops underline, subscript and superscript with no warning (Settled, 2026-12-02) | low | admin | One Cmd+Z back in rich text restores them, and `docs/fields.md` names the formats Markdown drops | An editor who saves before undoing loses the formats |

**Rollout:** a new field type; nothing changes until a host sets `type: "richtext"`. Lexical becomes the
plugin's first `dependencies` entry, installed with the plugin.

**Rollback:** set the field back to `textarea`; a script through `formatPlainText` turns its column into
plain text.

## Dependencies

- Lexical at exact versions, in the plugin's `dependencies`: `lexical`, `@lexical/react`,
  `@lexical/rich-text`, `@lexical/list`, `@lexical/link`, 0.53.0 (approved by the user on 2026-11-07 for
  1g). A host using the built plugin installs them with it; under `yarn dev` the host takes them
  from the plugin's `node_modules` and installs nothing (1a).
- `sub-input-safety` (main spec D36) before sub-phase 1b: the link policy, its URL check and the control
  character check, which `validateDocument` calls.
- The store read returns the document from `sub-collections-and-documents` 1h on; until then only the
  Admin API carries it.
- Phase 3, production dependencies, each approved by the user (AGENTS.md, "Ask First") before its
  sub-phase, then added by the user at exactly 0.53.0 and named in a changeset: `@lexical/markdown` in
  `dependencies` for 3b; `@lexical/extension` moved from `devDependencies` to `dependencies` for 3d, as
  the bundler leaves it out of the Admin bundle and a host does not install a development dependency.
  3a and 3c need no package.
- 3c and 3d need [sub-storefront-rendering](./2026-11-29-sub-storefront-rendering.md) 1c, the render
  core and the React adapter, which each of them extends (New features, Rendering).

## Acceptance Criteria

- [x] `type: "richtext"` on a text column gives a Lexical editor with no model change; formatted text is
      saved, reloaded, published and restored.
- [x] A field's features decide its toolbar, its paste and what a save accepts; a document outside them
      answers 400 at the field's path. The paste covers Markdown (3b). The filter of a pasted HTML
      document is 1e's and moved to the main spec.
- [x] Global `richText` sets every field's defaults, and a field's list or function changes them.
- [x] A failed save writes back the stored text; a save that changes nothing leaves the field out of
      `changed_fields`.
- [x] A page without a `richtext` field loads no Lexical.
- [x] Phase 3: the editor opens over the whole Admin and closes with its text, selection and history
      kept; Markdown shortcuts apply only the field's features; a field whose actions hold the Markdown
      view is edited as Markdown and saves the document its Markdown makes; each new feature is offered
      and saved only in a field that has it, and the plugin's renderers draw its nodes and marks.

## Phasing

| Sub-phase | Goal | The user can try |
|---|---|---|
| **1a Probe** | Lexical as the plugin's dependency, a bare editor in the form toolkit, built and run in the host | An editor shows and takes bold text in the host's Admin |
| **1b The field** | Config and registry with features, `src/shared/rich-text/`, the schema, the write, the Admin read, versions, the 1a editor on the field | Bold text saved, reloaded, published and restored |
| **1c Extension API** | The editor on `LexicalExtensionComposer`, `RichTextExtension` and `HistoryExtension`, with no deprecated or legacy Lexical API left | The description edits, bolds, undoes and saves as before |
| **1d Toolbar** | Each feature's extensions and controls, the format guard, undo and redo, the block type menu, lists, the link popover | Headings, lists, quotes and links edited; Cmd+U and a feature the field lacks do nothing |
| **1e Paste and versions** (moved to the main spec) | The paste filter on pasted nodes, the version view as plain text | A paste from a word processor keeps only the field's features; a version lists its text |
| **2 Store** | The object in the store read, with `sub-collections-and-documents` 1h; the renderers of `sub-storefront-rendering` | A storefront renders a page's rich text |
| **3a Full screen** | The full-screen mode | A long description edited over the whole Admin, Escape closing it and not the Drawer |
| **3b Markdown shortcuts** | `MarkdownShortcutsExtension` from the field's features; `@lexical/markdown` | `## `, `- `, `> ` and `**bold**` typed into a heading, a list, a quote and bold text |
| **3c Text formats** | Underline, strikethrough, inline code, subscript, superscript in the defaults (Settled, 2026-12-01), rendered by the core; after `sub-storefront-rendering` 1c | A field given them formats, saves and renders; one without them refuses each |
| **3d Horizontal rule** | `horizontalRule`, outside the defaults (Settled, 2026-12-01); the checklist dropped (Settled, 2026-12-03); `@lexical/extension` in `dependencies` | A rule inserted, saved and rendered |
| **3e Images** (moved to the main spec) | Images from the media library | An image inserted and rendered |
| **3f Commerce links** (moved to the main spec) | Links to products and categories | A product link inserted and rendered |
| **3h Moving paragraphs** | A drag handle beside each top-level block, through `DraggableBlockPlugin_EXPERIMENTAL` of `@lexical/react` (Settled, 2026-12-02) | A paragraph, a heading, a list and a quote dragged above and below each other |
| **3i Markdown view** | `admin.actions` with `MarkdownViewAction()`, off by default, `EditorItem` for the toolbar and the "Actions" menu, the field edited as Markdown in a text area, read back into the document when the view opens and at each change, with the rich text controls disabled but full screen (Settled, 2026-12-02), after 3h | The view turned on for a field, a description switched to Markdown, edited, saved and reloaded as rich text, and superscript gone after the switch and back with one Cmd+Z |
| **3j Editor features** | `markdownShortcuts`, `fullScreen` and `dragHandle` as features in the defaults, read by the editor (Settled, 2026-12-02, after the review of 3i), after the commits of 3i | A field on the defaults works as before, and one with `features: [BoldFeature()]` has no shortcuts, full screen or drag handle |
| **3l Editor feature registry** | `EDITOR_FEATURES` and `EDITOR_ACTIONS`, one entry per feature and action with its extensions, items, block types, Markdown and plugins, gathered by the editor (Settled, 2026-12-03), after 3j | The editor works as before: formats, headings, lists, links, shortcuts, the Markdown view, full screen and the drag handle |
| **3m The Markdown view as a feature** | `markdownView` with `MarkdownViewFeature()`, off by default, and `admin.actions` removed (Settled, 2026-12-03, after the review of 3l), after 3l's commits | A field with `MarkdownViewFeature()` opens the Markdown view from the "Actions" menu, and a field on the defaults shows no menu |
| **3k Rich text docs** | `docs/rich-text.md` with the Features table (Settled, 2026-12-02, after the review of 3i, and 2026-12-03, after the review of 3l) | A developer finds every feature, its factory and its default, in one place |
| **3g A host's own features** (moved to the main spec) | Through the Admin extension registry, with a host's own toolbar actions; a host's blocks come with `BlocksFeature` of [sub-rich-text-blocks](../2026-11-29-sub-rich-text-blocks.md) | A host's feature in the toolbar |
| **4a The rich text entry** | `@mostrajs/cms/shared/rich-text` with the shorter names, `constants.ts`, the check split in `validate/` (Settled, 2026-12-02) | A storefront renders and checks rich text through the new entry |

Later sub-phases get their steps when they are next. 3a, 3b, 3c, 3h, 3i, 3j, 3k, 3l, 3m and 4a are
done: the user's walkthrough in the host passed for 3b, 3h, 3i, 3j, 3l and 3m (2026-12-03), and 3k's
reading of the page. 3d is done too (2026-12-03), so Phase 3 is done but the deferred 3e, 3f and 3g.
The sub-spec closed on 2026-12-09. The deferred 1e, 3e, 3f and 3g moved to the main spec's
Implementation Order, each to become a sub-spec of its own when it is taken up.

## Implementation Plan

### Sub-phase 1a - Probe

**Goal:** Lexical resolves, builds and runs in the host's Admin, loaded lazily from the plugin's form
toolkit, before any field is built on it.

**Prerequisites:** none.

1. **P1a.1 - Lexical as a dependency**
   - **Outcome:** `lexical`, `@lexical/react`, `@lexical/rich-text`, `@lexical/list`, `@lexical/link` at
     exactly 0.53.0 in the plugin's `dependencies`; a changeset (`patch`) naming them.
   - **Areas:** `package.json`, `yarn.lock`, `.changeset/`
   - **Changes:** the user runs `yarn add` with the five packages at `0.53.0` exactly (the plugin's
     installs are the user's); nothing imports them yet.
   - **Verification:** `yarn typecheck` and `yarn typecheck:admin` pass; `package.json` lists the exact
     versions.

2. **P1a.2 - A bare editor in the toolkit**
   - **Outcome:** `RichTextInput` in `src/admin/components/manager-form-fields/fields/richtext-field/`:
     Lexical's `LexicalComposer` with `RichTextPlugin`, `HistoryPlugin` and a **B** button, its value a
     serialized document, `onChange` on each change; a `richtext` entry in `ManagerFormFieldType` and
     `FIELD_INPUTS`. `RichTextField` loads `richtext-editor.tsx` through `React.lazy`, and a lint rule
     keeps Lexical and the editor out of every other import. No CMS imports.
   - **Areas:** `src/admin/components/manager-form-fields/`
   - **Changes:** the input and its lazy entry; the toolkit's own `RichTextValue` type.
   - **Verification:** `yarn typecheck:admin`, `yarn lint` (the toolkit boundary), format check.

3. **P1a.3 - The probe in the host**
   - **Outcome:** the host's Admin shows the editor for one `textarea` field of the test page, switched
     in the plugin's form for the probe only, and keeps bold text in the form's state.
   - **Areas:** `src/admin/cms/common/utils/build-field-config.ts` (a probe switch, removed in 1b)
   - **Changes:** the probe maps one named field to `richtext` in the Admin only; nothing is saved
     through it, and the switch is never committed: 1a's commits are P1a.1 and P1a.2.
   - **Verification:** the user's `yarn dev` in the plugin, the host's install, the host's Vite cache
     cleared, then the walkthrough: the editor shows, takes bold text, and a page without the field
     loads no Lexical chunk (the network tab).

**Exit gate of 1a:** typecheck, admin typecheck, lint and format pass; the host's walkthrough shows the
editor; the probe switch is reverted. Then the steps of 1b are written.

### Sub-phase 1b - The field

**Goal:** a `richtext` field is configured, checked, written, read and versioned by the server, and
edited in the Admin with the 1a editor, whose toolbar is **B** only until 1d.

**Prerequisites:** 1a; `sub-input-safety` (done).

1. **P1b.1 - The read placement, renamed**
   - **Outcome:** `MediaPlacement` is `ReadPlacement`, and `src/lib/media/build-media-placement.ts` with
     its test is `src/lib/document/build-read-placement.ts`, exporting `buildReadPlacement`; nothing
     else changes.
   - **Areas:** `src/lib/media/`, `src/lib/document/`, the steps, utils and workflows importing them.
   - **Changes:** `git mv` of the file and its test, then the type's and the function's new names and
     the import paths only. Its own commit, before any content change.
   - **Verification:** `yarn typecheck`, `yarn test:unit`; `git status --short` shows `R`, not `RM`.

2. **P1b.2 - `src/shared/rich-text/`**
   - **Outcome:** `RichTextFeature`, `RichTextHeading`, `RichTextDocument` and `RichTextSettings`
     (`features`, `headings`, `linkPolicy`) with the built-in features and the default headings;
     `parseRichText`, `validateRichText`, `isRichTextEmpty` and `formatPlainText`, one file each, following
     Features and Value. The functions are exported through `./shared`, the types from the package root
     too.
   - **Areas:** `src/shared/rich-text/`, `src/shared/index.ts`, `src/index.ts`
   - **Changes:** `validateRichText` walks the document's nodes and answers `{ path, message }` per
     error, checking links with `validateUrl` and text with `hasControlCharacters`; it reads
     `RichTextSettings`, never a field of `src/lib/`.
   - **Verification:** a unit test per function in `src/shared/rich-text/__tests__/`, every row of Edge
     Cases on `validateRichText` and `parseRichText` included; `yarn lint` (the `src/shared/` boundary).

3. **P1b.3 - Config and registry**
   - **Outcome:** `Config.richText`, `RichTextField` in `FieldConfig`, the `richtext` kind on a `text`
     column; `FieldDefaults` carries the config's `richText` resolved over the built-in defaults;
     `prepareField` resolves a field's `features` - a list, or a function run once - `headings` and
     `linkPolicy`, and `Field` carries them into the projection. Every refusal of Config is in place.
   - **Areas:** `src/lib/config/types.ts`, `src/lib/field/`, `src/lib/collection/`, `src/lib/registry/`,
     `.changeset/` (`minor`, a new field type)
   - **Changes:** a resolver beside `prepare-link-policy.ts`; the refusals of `searchable`, a slug's
     `from`, `useAsTitle`, `defaultColumns` and a component node where each of those is checked now.
   - **Verification:** unit tests in `src/lib/registry/__tests__/` and `src/lib/config/__tests__/` for
     each resolution and refusal; `yarn typecheck`; `npx tsc -p tsconfig.json --emitDeclarationOnly`
     and `yalc publish --push --no-scripts` for the host.

4. **P1b.4 - The schema**
   - **Outcome:** `buildDocumentSchema` checks a `richtext` value through `validateRichText`, each error at
     the field's path; a document `isRichTextEmpty` counts as empty, so the field's schemas get `null`
     and one refusing `null` makes the field required.
   - **Areas:** `src/lib/document/build-document-schema.ts`
   - **Verification:** unit tests of the schema: a valid document, an unknown node, a `javascript:` link,
     a heading level outside `headings`, an empty document in a required and in an optional field, in a
     document and in a block.

5. **P1b.5 - The write**
   - **Outcome:** `prepareDocumentWrite` writes each `richtext` value of the document's row and of every
     block row as `JSON.stringify(document)`, an empty one as `null`.
   - **Areas:** `src/lib/document/prepare-document-write.ts`
   - **Verification:** unit tests of `prepareDocumentWrite`: a document's field, a block's field in a
     repeater, an empty document.

6. **P1b.6 - The Admin read**
   - **Outcome:** `buildReadPlacement` carries each model's `richtext` fields beside its media fields;
     `completeAdminDocumentRead` turns each `richtext` value through `parseRichText`, at any depth, in the
     row and in the latest version's snapshot.
   - **Areas:** `src/lib/document/build-read-placement.ts`, `src/lib/media/types.ts`,
     `src/workflows/cms/utils/build-admin-document.ts`
   - **Verification:** unit tests of `buildReadPlacement` and `completeAdminDocumentRead`: a stored
     document, plain text read as paragraphs, a block's value in a repeater, a snapshot.

7. **P1b.7 - Versions**
   - **Outcome:** `prepareCmsVersionSnapshotStep` turns each `richtext` value of the document, of
     `previous` and of their blocks through `parseRichText` before it stores and compares them.
   - **Areas:** `src/workflows/cms/steps/prepare-cms-version-snapshot.ts`
   - **Verification:** a step test: the snapshot holds an object; a save that changes nothing, with
     `previous` a stored row holding the text, leaves the field out of `changed_fields`; a changed
     document puts it in.

8. **P1b.8 - The routes, against the test module**
   - **Outcome:** `callout.body` is `richtext` and the tests sending it a text send a document;
     `TestRecipe` has a nullable `summary` column, a `richtext` field of the recipe.
   - **Areas:** `integration-tests/modules/test-content/`, `integration-tests/http/cms/`
   - **Changes:** the model's column, then a stop: the user runs `yarn test:db:generate`. Then HTTP
     tests in `admin-cms-documents.spec.ts`: a save and a read of a document's and a block's rich text
     as objects; 400 at the field's path for an unknown node, a `javascript:` link and a heading the
     field does not allow; the `validate` route; a restore of a version; a column holding plain text
     read as paragraphs; and, beside the existing compensation tests, a save failing after the content
     was written leaves the stored text in the column.
   - **Verification:** `yarn test:db:up`, `yarn test:integration:http`, `yarn test:db:down`, run by the
     agent.

9. **P1b.9 - The editor on the field**
   - **Outcome:** `build-field-config.ts` maps a `richtext` field to the toolkit's `richtext` input with
     `richText: { features, headings, linkPolicy }` on `ManagerFormFieldConfig`, typed by the toolkit;
     `buildFieldDefaults` starts an empty field at `null`, and the editor hands back `null` for an
     empty document. The toolbar stays **B**.
   - **Areas:** `src/admin/cms/common/utils/`, `src/admin/components/manager-form-fields/`
   - **Verification:** unit tests of `buildFieldConfig` and `buildFieldDefaults`; `yarn typecheck:admin`,
     `yarn lint`, `yarn format:check`.

10. **P1b.10 - The walkthrough in the host**
    - **Outcome:** one field of the host's config, on a `text` column the user picks, is `richtext`.
    - **Changes:** the host's config only; the declarations and `yalc publish` of P1b.3 when the types
      changed since.
    - **Verification:** the host's typecheck and config test; the user's walkthrough: bold text saved,
      reloaded, published, and an older version restored; the column holds the document's JSON.

**Exit gate of 1b:** unit tests, HTTP tests, typecheck, admin typecheck, lint and format pass; the
host's walkthrough passes. Then the steps of 1c are written.

### Sub-phase 1c - Extension API

**Goal:** the editor uses Lexical's extension API only, so no deprecated or legacy part of
`@lexical/react` is left, and 1d adds each feature as an extension. Nothing changes for the editor.

**Prerequisites:** 1b.

1. **P1c.1 - `@lexical/history` as a dependency**
   - **Outcome:** `@lexical/history` at exactly 0.53.0 in the plugin's `dependencies`, beside the other
     Lexical packages; the `patch` changeset of 1a names it.
   - **Areas:** `package.json`, `yarn.lock`, `.changeset/lexical-dependencies.md`
   - **Changes:** the user runs `yarn add @lexical/history@0.53.0 --exact`; the bundler leaves a declared
     package out of the Admin bundle, so `HistoryExtension` must be declared to be imported.
   - **Verification:** `yarn typecheck:admin`; `package.json` lists the exact version.

2. **P1c.2 - The editor on `LexicalExtensionComposer`**
   - **Outcome:** `richtext-editor.tsx` builds a root extension once per mounted field - `namespace`,
     `NODES`, `THEME`, `editable`, `onError` and `$initialEditorState` from the field's value, with
     `RichTextExtension` and `HistoryExtension` as dependencies - and renders it in
     `LexicalExtensionComposer` with `contentEditable={null}`, its own `ContentEditable` keeping the
     attributes `Form.Control` hands it. `LexicalComposer`, `RichTextPlugin`, `HistoryPlugin` and
     `LexicalErrorBoundary` are gone; `OnChangePlugin` and the toolbar stay children of the composer.
   - **Areas:** `src/admin/components/manager-form-fields/fields/richtext-field/richtext-editor.tsx`
   - **Changes:** the editor only; the lazy entry, the value and the toolbar's **B** are unchanged.
   - **Verification:** `yarn typecheck:admin`, `yarn lint` (the Lexical boundary), `yarn format:check`;
     the language service's deprecation diagnostics (6385, 6387) over `src/` list nothing, and no file
     imports `LexicalComposer`, `LexicalRichTextPlugin` or `LexicalHistoryPlugin`.

3. **P1c.3 - The walkthrough in the host**
   - **Outcome:** the host's image and text description behaves as after 1b.
   - **Verification:** the user's walkthrough: a stored description loads, bold text is typed, undone
     and redone, saved and reloaded; an emptied editor saves `null`; the editor's chunk loads only when
     the card opens.

**Exit gate of 1c:** admin typecheck, lint and format pass, no deprecation diagnostic is left, and the
host's walkthrough passes. Then the steps of 1d are written.

### Sub-phase 1d - Toolbar

**Goal:** the editor offers the field's features and no other: each feature adds its Lexical extensions
and its controls, a guard refuses anything outside them, and the toolbar has undo and redo, the block
type menu, lists and links.

**Prerequisites:** 1c.

1. **P1d.1 - `@lexical/selection` and `@lexical/extension`**
   - **Outcome:** `@lexical/selection` at exactly 0.53.0 in `dependencies`, for `$setBlocksType`;
     `@lexical/extension` at exactly 0.53.0 in `devDependencies`, for `buildEditorFromExtensions` in the
     unit tests. The changeset of 1a names `@lexical/selection`.
   - **Areas:** `package.json`, `yarn.lock`, `.changeset/lexical-dependencies.md`
   - **Changes:** the user runs `yarn add @lexical/selection@0.53.0 --exact` and
     `yarn add -D @lexical/extension@0.53.0 --exact`.
   - **Verification:** `yarn typecheck:admin`; `package.json` lists the exact versions.

2. **P1d.2 - Features as extensions, and the format guard**
   - **Outcome:** `richtext-field/editor/` holds the feature table - per built-in feature its extensions
     and the text formats it adds - and a format guard extension, configured with the field's features
     and headings, that handles `FORMAT_TEXT_COMMAND` for a format the field lacks, unless the selection
     already has it, and refuses a list or an alignment the field lacks. The block type menu offers only
     the field's block types, so the guard holds no rule for them. The editor's root extension
     depends on `RichTextExtension`, `HistoryExtension` with `maxDepth: 100`, the extensions of the field's
     features - `ListExtension`, and `LinkExtension` with `validateUrl` from `src/shared/` and the field's
     link policy - and the guard. The toolbar is still **B**.
   - **Areas:** `src/admin/components/manager-form-fields/fields/richtext-field/`, `eslint.config.ts`
   - **Changes:** the Lexical boundary lets `richtext-field/editor/` import Lexical and refuses an import
     of that folder from anywhere but `richtext-editor.tsx`.
   - **Verification:** a unit test of the guard on an editor built with `buildEditorFromExtensions`: bold
     applies in a field with `bold`, italic and underline do nothing in it, a stored italic toggles off,
     and a link to `javascript:` is not made; `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.

3. **P1d.3 - The toolbar**
   - **Outcome:** controls in a fixed order, each shown when the field has its feature: undo and redo,
     disabled while there is nothing to undo or redo; the block type menu - paragraph, the field's
     heading levels, quote - shown with `heading` or `quote`, or while the selection sits in a block the
     field lacks, which it can then turn into a paragraph; **B** and *I*; bulleted and numbered list,
     each pressed while the selection is in one and removing it then. Icons from `@medusajs/icons` where
     one exists, a letter otherwise, each with an accessible name.
   - **Areas:** `richtext-field/editor/`, `src/admin/i18n/json/en.json`
   - **Changes:** the block types the menu offers come from a pure helper over the features, the headings
     and the current block.
   - **Verification:** a unit test of that helper; `yarn typecheck:admin`, `yarn lint`,
     `yarn format:check`.

4. **P1d.4 - The link popover**
   - **Outcome:** the link button and Cmd+K open a popover over the selection: a URL input checked as
     the editor types with `validateUrl` and the field's link policy, showing the server's message; an
     "Open in a new tab" switch (`target: "_blank"`); apply and remove. While the selection is in a link
     the field no longer allows, the popover offers only removing it.
   - **Areas:** `richtext-field/editor/`, `src/admin/i18n/json/en.json`
   - **Verification:** `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.

5. **P1d.5 - The walkthrough in the host**
   - **Outcome:** the host's image and text description offers every built-in feature.
   - **Verification:** the user's walkthrough: a heading of each level, a quote, both lists and a link
     to a page and to `mailto:` saved, reloaded and published; a `javascript:` link refused in the
     popover; Cmd+U doing nothing; undo and redo across those changes. Then the description set to
     `features: ["bold", "link"]` for a moment: only **B** and the link show, Cmd+I does nothing, and a
     stored heading can be turned back into a paragraph; the config is set back.

**Exit gate of 1d:** unit tests, admin typecheck, lint and format pass; the host's walkthrough passes.
Then the steps of 1e are written.

### Sub-phase 1e - Paste and versions

Deferred (user, 2026-11-17): its steps are written when it is taken up. Its goal: a paste filter, as an extension handling
`SELECTION_INSERT_CLIPBOARD_NODES_COMMAND` of `lexical` 0.53.0, that keeps of the pasted nodes only
what the field's features allow, so a stored document still loads whole; and the version view writing a
`richtext` value as `formatPlainText`, shortened. Verified by the user's walkthrough in the host.

### Sub-phase 3a - Full screen

**Goal:** a `richtext` field's editor opens over the whole Admin and closes again, as the same editor,
so a long text is edited at full size (Proposed Solution, "Full-screen mode").

**Prerequisites:** 1d. No package and no Open Question.

1. **P3a.1 - The full-screen layer and its button**
   - **Outcome:** `richtext-editor.tsx` keeps whether the editor is full screen and provides it, with
     its toggle, through a context; its wrapper switches between the card and the full-screen layer as
     "Full-screen mode" sets it out - `fixed inset-0 z-50`, the label in a slot of its own, the
     `max-w-[720px] mx-auto` column, `overscroll-behavior` inline. The element is the same in both
     states. `FullScreenButton` is the last entry of `TOOLBAR_CONTROLS`, always shown. Its icon and its
     accessible name follow the state, with no `aria-pressed` (Full-screen mode), and closing full
     screen moves the focus to it. The
     link popover's and the block type menu's content take `z-50`.
   - **Areas:** `richtext-field/richtext-editor.tsx`, `richtext-field/editor/hooks/use-full-screen.ts`
     (the context and its hook), `richtext-field/editor/toolbar/full-screen-button.tsx`,
     `toolbar-controls.ts`, `link-popover.tsx`, `block-type-menu.tsx`,
     `src/admin/components/manager-form-fields/i18n/json/en.json` and `pl.json` (`codee-ui-copy`)
   - **Changes:** every class the step adds is one the dashboard or `@medusajs/ui` already uses, checked
     in their `dist` (Current State).
   - **Verification:** `yarn test:unit` (the translations' test), `yarn typecheck:admin`, `yarn lint`,
     `yarn format:check`; the button opens and closes full screen under the user's `yarn dev`.

2. **P3a.2 - Escape**
   - **Outcome:** while full screen, a `keydown` listener on `window` in the capture phase stops Escape
     and closes full screen when the focus is inside the wrapper, and lets it through otherwise; the
     listener is removed when full screen closes or the field unmounts.
   - **Areas:** `richtext-field/editor/hooks/use-full-screen-escape.ts`, its decision a pure function
     in `richtext-field/editor/utils/`
   - **Verification:** a unit test of the pure function: Escape with the focus in the editable area or
     on a toolbar button closes; Escape with the focus outside the wrapper, and any other key, do not;
     `yarn typecheck:admin`, `yarn lint`, `yarn format:check`.

3. **P3a.3 - The walkthrough in the host**
   - **Outcome:** the host's rich text field works in full screen wherever a form shows.
   - **Verification:** the user's walkthrough in a document's Drawer, in a block's stacked modal and on
     the document page: full screen fills the window and covers the dashboard's shell; text typed before and after a switch undoes in one
     history; Escape closes full screen and leaves the Drawer open; with the link popover open, Escape
     closes the popover first; the link popover and the block type menu show above the layer; a
     disabled field opens read-only; the editor's chunk still loads only when the field shows.

**Exit gate of 3a:** unit tests, admin typecheck, lint and format pass; the host's walkthrough passes,
or, should the walkthrough show full screen held inside the Drawer, the fallback of Risks is raised
with the user before anything else is built. Then the steps of 3b are written, once the Open Questions
are answered.

### Sub-phase 3c - Text formats

**Goal:** underline, strikethrough, inline code, subscript, and superscript, each a feature in the
defaults. The toolbar offers each, a save checks each, and the plugin's renderers draw each (Settled,
2026-12-01).

**Prerequisites:** 1d, and `sub-storefront-rendering` 1c (released in 0.1.3). No package.

1. **P3c.1 - The features**
   - **Outcome:** `underline`, `strikethrough`, `inlineCode`, `subscript`, and `superscript` join
     `RichTextFeatureProps`, `ResolvedRichTextFeatureProps`, and `RICH_TEXT_FEATURE_DEFINITIONS`. Each
     sits in a file of its own with its factory and its `formatBit` (8, 4, 16, 32, 64). The factories are
     `UnderlineFeature()`, `StrikethroughFeature()`, `InlineCodeFeature()`, `SubscriptFeature()`, and
     `SuperscriptFeature()`. `RichTextTextFormatByKey` maps each format feature to Lexical's name of its
     format, as `./shared` may not import Lexical. `RichTextFeatureDefinition` gains `textFormat`, typed
     by that map, and `bold` and `italic` carry it too. The five join `DEFAULT_RICH_TEXT_FEATURES` after
     `italic`. Their factories are exported where `BoldFeature` is.
   - **Areas:** `src/shared/rich-text/types.ts`, `src/shared/rich-text/features/` (five new files,
     `bold-feature.ts`, `italic-feature.ts`, `rich-text-feature-definitions.ts`, and
     `default-rich-text-features.ts`), `src/shared/index.ts`, and `src/lib/index.ts`.
   - **Verification:** unit tests of `prepareRegistry`, which runs `prepareRichTextFeatures`. Each
     factory is taken, and a field whose features are a function of `{ defaultFeatures }` gets the five.
     Then `yarn typecheck`.

2. **P3c.2 - The check at a save**
   - **Outcome:** `validateRichText` allows each format's bit in a field with its feature, as it already
     reads `formatBit`. It refuses the bit elsewhere and names the format. A text node holding both bit
     32 and bit 64 is refused at its path. When the field lacks either feature, the refusal of that bit
     is the one error.
   - **Areas:** `src/shared/rich-text/validate-rich-text.ts`.
   - **Verification:** unit tests of `validateRichText`. Each format is allowed with its feature and
     refused without it, and subscript with superscript is refused once.

3. **P3c.3 - The editor**
   - **Outcome:**
     - The selection state holds each format feature's state by its key, read through
       `hasFormat(textFormat)`. The format guard reads `textFormat` instead of the feature's key.
     - `TEXT_FORMATS`, beside the toolbar's controls, holds the seven formats in the toolbar's order.
       `listTextFormats` lists those the field offers. Each button shows a glyph.
     - Lexical renders inline code, subscript, and superscript as `code`, `sub`, and `sup`, which the
       dashboard's base styles draw. Underline takes `underline` and strikethrough takes
       `line-through`, both compiled into the dashboard's CSS.
     - Lexical gives text with both underline and strikethrough one class alone. Two of the dashboard's
       classes would draw one line, as each sets `text-decoration-line`. So the editor renders a `style`
       element with a rule for a class of the plugin's own (`editor/editor-styles.ts`).
     - Lexical renders text that is bold and italic as `strong` alone and marks the italic only by the
       theme's class. The dashboard holds no `italic`, so italic takes a class of the plugin's own too.
     - The labels go to `en.json` and `pl.json` (`codee-ui-copy`).
   - **Areas:** `editor/types.ts`, `editor/hooks/use-selection-state.ts`, `editor/toolbar/text-formats.ts`,
     `editor/utils/list-text-formats.ts`, `editor/utils/get-text-format.ts`,
     `editor/toolbar/format-buttons.tsx`, `editor/extensions/feature-guard-extension.ts`,
     `editor/theme.ts`, `editor/editor-styles.ts`, `richtext-editor.tsx`, and
     `src/admin/components/manager-form-fields/i18n/json/en.json` and `pl.json`.
   - **Verification:** unit tests of `listTextFormats`, `getTextFormat`, the guard's format list, and
     `TEXT_FORMATS` against the definitions. Then the translations' test, `yarn typecheck:admin`,
     `yarn lint`, and `yarn format:check`.

4. **P3c.4 - The renderers and the docs**
   - **Outcome:** `RenderKey` gains the five keys. The render tree's marks draw them from the outside in
     after `strong` and `em`: `u`, `s`, `sub` or `sup`, then `code`. `formatHtml` and `RichText` render
     them with no change of their own, and a host's component replaces each by its key.
     `docs/fields.md` lists the five features and the new defaults. `docs/rendering-rich-text.md` lists
     the five keys and their elements.
   - **Areas:** `src/shared/rich-text/render/types.ts`, `render/build-rich-text-render-tree.ts`,
     `docs/fields.md`, and `docs/rendering-rich-text.md`.
   - **Verification:** unit tests of `buildRichTextRenderTree` and `formatHtml`: each format's element,
     the order of nested marks, and a host's component for a mark. The user reads the docs.

5. **P3c.5 - The changeset and the walkthrough in the host**
   - **Outcome:** a `patch` changeset. It says that a field using the default features shows the five
     new formats after the upgrade, and how a host leaves them out. The README has no `Upgrading`
     section: the changelog carries what changes (user, 2026-12-02).
   - **Verification:** the user's walkthrough under `yarn dev`, then on a host that installs the
     package:
     - A field with the default features offers the seven formats, each glyph drawn in its format.
     - Each format is applied, saved, and still there after a reload.
     - Underline, strikethrough, and both together draw their lines.
     - The host's storefront renders each format through `RichText`.
     - A field whose own features leave out `underline` ignores Cmd+U. A save holding underline in it
       answers 400 at the field's path.

**Exit gate of 3c:** the gate (`yarn lint`, `yarn typecheck`, `yarn typecheck:admin`,
`yarn format:check`, and `yarn test:unit`) passes, and the host's walkthrough passes.

### Sub-phase 3b - Markdown shortcuts

1. **P3b.1 - The dependency**
   - **Outcome:** `@lexical/markdown` is in `dependencies` at exactly 0.53.0, beside the other Lexical
     packages, added by the user.
   - **Areas:** `package.json`, `yarn.lock`.
   - **Verification:** `yarn typecheck:admin` resolves `@lexical/markdown`. The lint boundary keeps it
     inside the editor's folder, as it keeps every `@lexical/*` import.
2. **P3b.2 - The transformers of a field**
   - **Outcome:** `richtext-editor/utils/list-markdown-transformers.ts` lists the transformers a field's
     features allow: a heading transformer of the plugin's own for the field's levels only, the bulleted
     and numbered lists, the quote, and the text formats Markdown writes, bold, italic, strikethrough and
     inline code. A feature the field lacks adds nothing, and `[text](url)` makes no link.
   - **Areas:** `richtext-editor/utils/`.
   - **Verification:** a unit test per feature set: the defaults, a field of `bold` alone, and headings
     limited to `h2` and `h3`, which turns `# ` into nothing.
3. **P3b.3 - The extension**
   - **Outcome:** `richtext-editor/extensions/markdown-shortcuts-extension.ts` registers
     `registerMarkdownShortcuts` with the field's transformers, and `buildFieldEditorExtension` adds it.
     `docs/fields.md` names the shortcuts, and a `patch` changeset says the editor takes them.
   - **Areas:** `richtext-editor/extensions/`, `docs/fields.md`, `.changeset/`.
   - **Verification:** the gate passes. A unit test on a headless editor turns `## ` into an `h2` and
     leaves `> ` as text in a field without `blockquote`.

4. **P3b.4 - Pasted Markdown**
   - **Outcome:** `richtext-editor/extensions/markdown-paste-extension.ts` handles `PASTE_COMMAND` when
     the clipboard's plain text holds Markdown: `$generateNodesFromMarkdownString` builds the nodes with
     the field's transformers, and the selection takes them. Beside HTML, which a browser or an editor
     copies with the text, only a line a block shortcut starts or a paired mark counts, so a copied page
     keeps Lexical's own handling, which 1e filters (user, 2026-12-02). `buildFieldEditorExtension` adds it, and `docs/fields.md` and the
     changeset say a paste of Markdown is turned too.
   - **Areas:** `richtext-editor/extensions/`, `docs/fields.md`, `.changeset/`.
   - **Verification:** the gate passes. A unit test on a headless editor pastes `## Title` and a
     bulleted list into a heading and a list, leaves `> quote` as text in a field without `blockquote`,
     and leaves a paste with HTML to Lexical.

**Exit gate of 3b:** the gate passes, and in the host `## `, `- `, `1. `, `> `, `**bold**` and `` `code` ``
typed into a field make a heading, two lists, a quote, bold text and inline code, while a field without
a feature leaves its shortcut as text. Markdown pasted from a text editor turns into the same.

### Sub-phase 3h - Moving paragraphs

Lexical 0.53.0 ships `DraggableBlockPlugin_EXPERIMENTAL` in `@lexical/react`, already a dependency. Its
`website-notion` example renders it under `LexicalExtensionComposer`, as this editor is built. It moves
the root's children only, so a list moves whole. It works with the mouse alone, through HTML drag and
drop, which a touch screen does not fire. It positions its handle and its drop line inside an
`anchorElem`, listens for the mouse on that element's parent, and shows the handle only while the
editor is editable. The handle and the line are ours, and its API is marked experimental.

1. **P3h.1 - The handle**
   - **Outcome:** `richtext-editor/drag-handle/drag-handle.tsx`, with its `index.ts`, a
     folder of its own from the start, so nothing moves when the handle gains parts (user, 2026-12-02),
     renders
     the plugin with a handle of `DotsSix` from `@medusajs/icons`, as the dashboard's own drag handles
     draw it, and a drop line in `bg-ui-fg-interactive`. Each class is one the dashboard holds
     (`cursor-grab`, `cursor-grabbing`, `pointer-events-none`, `opacity-0`), or a `cms-rich-text-*`
     class drawn by `EDITOR_STYLES`. `richtext-editor.tsx` wraps `ContentEditable` in a `relative`
     element, the anchor, with room on its left for the handle, in the card and in full screen. The
     handle's label is in `en.json` and `pl.json`.
   - **Areas:** `richtext-editor/`, the toolkit's `i18n/json/`.
   - **Verification:** the gate passes. The walkthrough of the exit gate checks the dragging, as a
     headless editor fires no drag events.
2. **P3h.2 - The keyboard** - dropped (user, 2026-12-02, after the review of 3h).
3. **P3h.3 - The docs**
   - **Outcome:** `docs/fields.md` says how a block is moved, and a `patch` changeset says it in one
     sentence.
   - **Areas:** `docs/fields.md`, `.changeset/`.
   - **Verification:** the gate passes.

**Exit gate of 3h:** the gate passes, and in the host a paragraph, a heading, a list and a quote are
dragged above and below each other in the card, in full screen and in a Drawer;
a disabled field shows no handle.

### Sub-phase 3i - Markdown view

**Goal:** a host turns the Markdown view on for a `richtext` field, which is then edited as Markdown in
a text area and saved as the same document. The toolbar and the "Actions" menu take one kind of item
(Proposed Solution, "Markdown view").

**Prerequisites:** 3b, for `@lexical/markdown` and `listMarkdownTransformers`, and 3h, for the anchor
the text area sits in. No package and no Open Question.

1. **P3i.1 - The actions in the config**
   - **Outcome:**
     - `RichTextAction`, `ResolvedRichTextAction` and `RichTextActionKey` in
       `src/shared/rich-text/types/action.ts`.
     - `MarkdownViewAction()` in `src/shared/rich-text/actions/markdown-view-action.ts`, and an empty
       `DEFAULT_ACTIONS` in `src/shared/rich-text/actions/constants/`. Both are exported where
       `BoldFeature` is.
     - `RichTextConfig` gains `admin.actions`, and a `richtext` field's `admin` becomes
       `RichTextFieldAdminConfig` with `actions`.
     - `prepareRichTextActions` in `src/lib/field/` resolves them, and `prepareField` keeps them on the
       prepared field.
     - `build-field-config.ts` hands them to the toolkit, whose `ManagerFormFieldConfig.richText` takes
       `RichTextEditorSettings`.
   - **Areas:** `src/shared/rich-text/`, `src/lib/config/types/rich-text.ts`,
     `src/lib/config/types/field.ts`, `src/lib/field/`, `src/lib/index.ts`,
     `src/admin/cms/common/utils/build-field-config.ts`, the toolkit's `types/field-config.ts` and
     `richtext-field/types/`.
   - **Verification:** unit tests of `prepareRegistry`:
     - A field without actions has none.
     - The config's list reaches a field without its own.
     - A field's function gets `{ defaultActions, rootActions }`.
     - A value that is not one of the plugin's actions, and a function that throws, stop the start.

     A test of `buildFieldConfig` passes the actions on. Then `yarn typecheck` and
     `yarn typecheck:admin`.

2. **P3i.2 - The conversion**
   - **Outcome:** `MARKDOWN_EXPORT_TRANSFORMERS` in `richtext-editor/markdown-view/constants/`, and
     `listMarkdownViewTransformers`, `formatMarkdown` and `applyMarkdown` in `markdown-view/utils/`,
     as "Markdown view" sets them out: their history tags, and no selection after either.
   - **Areas:** `richtext-editor/markdown-view/constants/`, `richtext-editor/markdown-view/utils/`.
   - **Verification:** a unit test of `listMarkdownViewTransformers` with the defaults, and with and
     without `link`. Tests on a headless editor with `HistoryExtension`:
     - A document of the default features comes back unchanged from opening the view: two heading
       levels, a nested list, a quote, the four formats Markdown writes, a link, and a line break inside
       a paragraph. The conversion keeps Lexical's defaults: a single newline is a line break and an
       empty line starts a paragraph, which a script on 0.53.0 confirmed (2026-12-02). The test catches
       a Lexical upgrade that changes it.
     - Underline and superscript leave their text unformatted.
     - In a field without features, a heading becomes a paragraph `## Title`, and bold text becomes
       `**bold**`. In a field with `italic` but not `bold`, Lexical's `*` reads `**bold**` as italic
       twice, so the text stays and no mark does.
     - `[a](https://example.com)` makes a link with `link` and stays text without it.
     - An empty text makes an empty document.
     - After opening the view and two merged `applyMarkdown` calls, the editor holds no selection, and one
       `UNDO_COMMAND` returns the document from before the view opened.

3. **P3i.3 - Editor items**
   - **Outcome:**
     - First, in a commit of its own, `toolbar/toolbar-controls.ts` becomes `toolbar/editor-items.ts`
       and `toolbar/types/toolbar-control.ts` becomes `toolbar/types/editor-item.ts`, through `git mv`,
       with only the import paths that keep the build working (AGENTS.md).
     - Then `ToolbarControl` becomes `EditorItem`, `ToolbarControlProps` becomes `EditorItemProps`,
       and `TOOLBAR_CONTROLS` becomes `EDITOR_ITEMS`, with `placement`, `views`, `readOnly` and an
       optional `isShown`.
     - `EditorViewContext`, `useEditorView` and `useEditorViewState` hold the view, `"richText"` only
       until P3i.4.
     - `Toolbar` renders the shown items of `placement: "toolbar"`. A pure `isItemDisabled` in
       `toolbar/utils/` works out `disabled` from the item, the view and the field.
     - Full screen declares both views and `readOnly`, and takes the `disabled` it is given.
   - **Areas:** `richtext-editor/toolbar/`, `richtext-editor/hooks/`, `richtext-editor.tsx`.
   - **Verification:** `git status --short` shows `R`, not `RM`, before the rename's commit. A unit test
     of `isItemDisabled`: an item outside its views, a disabled field with and without `readOnly`. The
     gate passes, and the toolbar works as before in the host.

4. **P3i.4 - The view**
   - **Outcome:** `markdown-view/markdown-view.tsx`, with its `index.ts`, renders the text area.
     The view opens through `formatMarkdown` and `applyMarkdown`, and each change goes through
     `applyMarkdown`. `richtext-editor.tsx` shows the text area in place of the hidden
     `ContentEditable`, as "Layout" sets it out, and leaves out the drag handle in the view.
     `FOCUSABLE_SELECTOR` gains `textarea:not([disabled])`. Each class is one the dashboard holds:
     `hidden`, `resize-none`, `bg-transparent` and `w-full` are in its `dist/app.css`.
   - **Areas:** `richtext-editor/markdown-view/`, `richtext-editor/hooks/`, `richtext-editor.tsx`,
     `hooks/use-full-screen-focus-loop.ts`.
   - **Verification:** the gate passes. The walkthrough of the exit gate checks the view, as P3i.5
     brings the item that opens it.

5. **P3i.5 - The Actions menu**
   - **Outcome:** `toolbar/actions-menu/`, which the toolbar renders last, renders the shown items of
     `placement: "actions"` as menu items, built as "The view" sets out. `toolbar/markdown-view-menu-item/`
     is the Markdown view's item, shown when the field's `actions` hold `markdownView`. Each folder has
     its `index.ts`. Their labels, "Actions", "Edit as Markdown" and "Edit as rich text", are in
     `en.json` and `pl.json` (`codee-ui-copy`).
   - **Areas:** `richtext-editor/toolbar/`, the toolkit's `i18n/json/`.
   - **Verification:** a unit test that each `RichTextActionKey` has an item in `EDITOR_ITEMS`. The gate
     passes, with the translations' test.

6. **P3i.6 - The docs**
   - **Outcome:** `docs/fields.md` gets "Markdown view" after "Markdown shortcuts". It shows how a host
     turns the view on, in `richText.admin.actions` and in a field's `admin.actions`. It says that a
     save stores the same document, and that underline, subscript and superscript are dropped, with one
     Cmd+Z to undo. A `patch` changeset names `MarkdownViewAction()` and `admin.actions`.
   - **Areas:** `docs/fields.md`, `.changeset/`.
   - **Verification:** the gate passes. The user reads the docs.

**Exit gate of 3i:** the gate passes, and the user's walkthrough in the host passes:
- A field without actions shows no "Actions" menu. With `MarkdownViewAction()` in the config or on the
  field, it does.
- A description is switched to Markdown, edited, saved, and reloaded as rich text with the edits.
- Superscript is gone after the switch and back, and one Cmd+Z restores it.
- In the view the rich text controls show disabled, full screen works, and the menu leads back.
- The view works in the card, in full screen and in a Drawer. In full screen, Tab loops through the
  text area and Escape closes full screen.
- A disabled field's menu is disabled.

### Sub-phase 3j - Editor features

**Goal:** Markdown shortcuts, full screen and the drag handle are features a field or the config can
leave out (Proposed Solution, "Editor features (3j)").

**Prerequisites:** 3i committed, with the fix its review asks for. No package and no Open Question.

1. **P3j.1 - The features**
   - **Outcome:** `markdownShortcuts`, `fullScreen` and `dragHandle` join `RichTextFeatureProps` and
     `ResolvedRichTextFeatureProps`, without options. Each sits in a file of its own in
     `src/shared/rich-text/features/` with its factory and its definition, `nodeTypes: []`, and joins
     `FEATURE_DEFINITIONS`. The three join `DEFAULT_FEATURES` after `link`, and their factories are
     exported where `BoldFeature` is.
   - **Areas:** `src/shared/rich-text/types/feature.ts`, `src/shared/rich-text/features/`,
     `src/shared/rich-text/index.ts`, `src/lib/index.ts`.
   - **Verification:** the factories' test. Unit tests of `prepareRegistry`: a field on the defaults has
     the three, and the registry takes each factory. A unit test of `validateDocument`: a field of the
     three alone takes paragraphs and refuses bold. Then `yarn typecheck`.

2. **P3j.2 - The editor**
   - **Outcome:** `buildFieldEditorExtension` adds the shortcut and paste extensions only with
     `markdownShortcuts`. The full-screen item's `isShown` asks for `fullScreen`. `RichTextEditor`
     renders `DragHandle`, and `pl-8` on the editable area, only with `dragHandle`.
   - **Areas:** `richtext-editor/extensions/build-field-editor-extension.ts`, `toolbar/editor-items.ts`,
     `richtext-editor.tsx`.
   - **Verification:** a headless editor test: without `markdownShortcuts`, `## ` stays text and a
     pasted Markdown list stays text. The test of `EDITOR_ITEMS`: the full-screen item shows only with
     `fullScreen`. The gate passes.

3. **P3j.3 - The changeset**
   - **Outcome:** a `patch` changeset names the three factories, and under "Behaviour changes" says
     that a field with a list of its own adds them, with the code.
   - **Areas:** `.changeset/`.
   - **Verification:** the gate passes.

**Exit gate of 3j:** the gate passes, and in the host a field on the defaults has the shortcuts, full
screen and the drag handle, while a field with `features: [BoldFeature()]` has none of them, and gets
each back when its factory joins the list.

### Sub-phase 3l - Editor feature registry

**Goal:** each feature brings its part of the editor in one entry, and the editor names no feature
(Proposed Solution, "Editor feature registry (3l)"). Nothing changes for a host or an editor.

**Prerequisites:** 3j committed. No package and no Open Question. Every file that moves into
`features/` moves in a commit of its own first, through `git mv`, with only the import paths that keep
the build working (AGENTS.md).

1. **P3l.1 - The registry and the core**
   - **Outcome:** `EditorFeature`, `EditorFeatureContext` and `EditorAction` in
     `richtext-editor/features/types/`. `EDITOR_FEATURES`, an entry per key, and `EDITOR_ACTIONS`.
     `listFeatureExtensions(settings)` in `features/utils/`. `buildFieldEditorExtension` keeps the core,
     `LinkExtension` with `validateUrl: () => false`, and adds the field's features' extensions. The link
     feature brings its `validateUrl`, and `markdownShortcuts` its two extensions, still reading the
     transformers as they do now.
   - **Areas:** `richtext-editor/features/`, `richtext-editor/extensions/build-field-editor-extension.ts`.
   - **Verification:** the existing tests of `buildFieldEditorExtension` pass unchanged: a link within
     the policy is made, one outside it and one in a field without links is not, which confirms the
     order in which Lexical merges `LinkExtension`'s configs. The test of the shortcut extensions'
     presence moves to `listFeatureExtensions`. The gate passes.

2. **P3l.2 - Nodes, theme, styles and the guard**
   - **Outcome:** each feature brings its `nodes`, `theme` and `styles`, and the lists their
     `refusedCommands`. `buildEditorTheme()` merges the core's theme with every feature's, and
     `listEditorStyles()` joins their rules, in place of `EDITOR_THEME` and `EDITOR_STYLES`.
     `buildFieldEditorExtension` registers every feature's nodes, in place of `NODES`. The guard refuses
     the `refusedCommands` of the features the field lacks, and its two list rules go.
   - **Areas:** `richtext-editor/features/`, `richtext-editor/constants/editor-theme.ts`,
     `richtext-editor/extensions/`.
   - **Verification:** unit tests: `buildEditorTheme()` equals today's `EDITOR_THEME`, and
     `listEditorStyles()` holds today's rules of `EDITOR_STYLES`, so nothing shows otherwise. The
     guard's existing tests pass: Cmd+U does nothing in a field without `underline`, and a list is
     refused in a field without lists and removed from one. The gate passes.

3. **P3l.3 - Markdown from the features**
   - **Outcome:** each feature's `markdownTransformers`. `listFeatureMarkdown(settings)` gathers the
     field's, and `listAllFeatureMarkdown()` every feature's, which the Markdown
     view writes with. `list-markdown-transformers.ts`, `listMarkdownViewTransformers` and
     `MARKDOWN_EXPORT_TRANSFORMERS` are removed, their tests moved to the new functions.
   - **Areas:** `richtext-editor/features/`, `richtext-editor/utils/`, `richtext-editor/markdown-view/`,
     `richtext-editor/extensions/`.
   - **Verification:** the moved tests pass with the same expectations: headings limited to the
     field's levels, no `LINK` among the shortcuts, `LINK` read back in a field with links, the Markdown
     view's round trip and its undo. The gate passes.

4. **P3l.4 - The toolbar from the features**
   - **Outcome:** `EditorItem` gains `group`. Each text format, each list, the link and full screen is
     an item of its feature, in its group. The block type menu offers the field's features'
     `blockTypes`. `listEditorItems(context)` gathers the core's history and block type menu, every feature's
     items and every action's, in the registry's order, those that show, in place of `EDITOR_ITEMS`. The toolbar draws a
     separator between two groups. `FormatButtons` and `ListButtons` give way to an item per format and
     per list.
   - **Areas:** `richtext-editor/features/`, `richtext-editor/toolbar/`.
   - **Verification:** unit tests of `listEditorItems`: the toolbar's order and groups as today, one
     item per action key, each format feature with an item. The existing tests of when an item shows, of the
     block type options and of the text formats pass, moved. The gate passes.

5. **P3l.5 - Plugins and the editable area**
   - **Outcome:** the drag handle is the `dragHandle` feature's plugin, with `editableClassName:
     "pl-8"`. `RichTextEditor` renders the field's features' plugins beside the editable area, outside
     the Markdown view and in an enabled field, and joins their classes. `findFeature` is called only in
     `features/`.
   - **Areas:** `richtext-editor/features/drag-handle/`, `richtext-editor/richtext-editor.tsx`.
   - **Verification:** `grep -rn findFeature` over `richtext-editor/` lists only `features/`. The gate
     passes.

**Exit gate of 3l:** the gate passes, and the user's walkthrough in the host finds the editor as after
3j: the seven formats, headings, both lists, quotes and links from the toolbar and the shortcuts, a
cleanup of a stored list in a field without lists, the Markdown view, full screen and the drag handle,
and a field with `features: [BoldFeature()]` offering bold alone.

### Sub-phase 3m - The Markdown view as a feature

**Goal:** the Markdown view is the feature `markdownView`, and a field has one list (Proposed Solution,
"The Markdown view as a feature (3m)"). A field with the feature works as one with the action did.

**Prerequisites:** 3l committed. No package and no Open Question. The folder
`features/markdown-view-action/` moves to `features/markdown-view/` in a commit of its own first,
through `git mv` (AGENTS.md).

1. **P3m.1 - The feature in `./shared`**
   - **Outcome:** `MarkdownViewFeature()` and `MARKDOWN_VIEW_FEATURE_DEFINITION` in
     `src/shared/rich-text/features/markdown-view-feature.ts`, the key in `RichTextFeatureProps` and its
     resolved props, the entry in `FEATURE_DEFINITIONS`, and the exports beside the other factories.
     The actions stay, so the repository keeps working.
   - **Areas:** `src/shared/rich-text/`, `src/lib/index.ts`.
   - **Verification:** unit tests: the factory's shape, `FEATURE_DEFINITIONS` holding the key with no
     node, `DEFAULT_FEATURES` without it, and `prepareRichTextFeatures` taking it. The gate passes.

2. **P3m.2 - The editor reads the feature**
   - **Outcome:** `MARKDOWN_VIEW_EDITOR_FEATURE` in `EDITOR_FEATURES`, holding the menu item.
     `EDITOR_ACTIONS`, `EditorAction` and the actions part of `listEditorItems` are removed, and the
     editor's settings are `RichTextSettings`.
   - **Areas:** `richtext-editor/features/`, `richtext-editor/toolbar/`, `richtext-field/types/`,
     `richtext-editor/richtext-editor.tsx`.
   - **Verification:** unit tests of `listEditorItems`: the Markdown view's item shows only in a field
     with `markdownView`, and a field on the defaults lists no item of `placement: "actions"`. The gate
     passes.

3. **P3m.3 - `admin.actions` removed**
   - **Outcome:** the config types, `prepareRichTextActions`, the prepared field's and the projection's
     actions, `build-field-config.ts`'s hand-over, `src/shared/rich-text/actions/` and `types/action.ts`
     are removed with their exports and tests.
   - **Areas:** `src/lib/config/types/`, `src/lib/field/`, `src/lib/registry/`,
     `src/admin/cms/common/utils/build-field-config.ts`, `src/shared/rich-text/`, `src/lib/index.ts`.
   - **Verification:** the tests of `prepareRegistry`, the field's preparation and `buildFieldConfig`
     pass without actions. A search finds no `MarkdownViewAction`, `RichTextAction` or `admin.actions`
     of rich text in `src/` and `docs/`. The gate passes.

4. **P3m.4 - Docs and changeset**
   - **Outcome:** `docs/fields.md`'s "Markdown view" turns it on with `MarkdownViewFeature()` in
     `features`. 3i's changeset, `.changeset/rich-text-markdown-view.md`, describes the feature.
   - **Areas:** `docs/fields.md`, `.changeset/`.
   - **Verification:** the docs' example matches the config types, checked by reading them. The gate
     passes.

**Exit gate of 3m:** the gate passes, and the user's walkthrough in the host finds the Markdown view in
the "Actions" menu of a field with `MarkdownViewFeature()`, editing and saving as after 3i, and no menu
in a field on the defaults.

### Sub-phase 3k - Rich text docs

**Goal:** rich text has a docs page of its own, `docs/rich-text.md`, in the order of "Rich text docs
(3k)". A developer finds every feature, its factory and its default in one table.

**Prerequisites:** 3i to 3m merged (PR #31), and the Features table with its Default column in
`docs/fields.md` (PR #32). No code changes, so no changeset (SDLC.md). The text moves word for word in
a commit of its own before it is edited (`codee-medusa-plugin-docs`, "Move before you rewrite").

1. **P3k.1 - The move**
   - **Outcome:** `docs/fields.md`'s "Rich text" section moves to `docs/rich-text.md` word for word,
     each heading one level up under `# Rich text`. `docs/fields.md` keeps a short paragraph and a link
     in its place. Every link into the section points at the new page: the field types table and the
     page's opening in `docs/fields.md`, "Links in a url field", and the opening of
     `docs/rendering-rich-text.md`. A link the moved text holds into `docs/fields.md` takes the page's
     name. The README's Documentation list gains "Rich text" after "Fields".
   - **Areas:** `docs/fields.md`, `docs/rich-text.md`, `docs/rendering-rich-text.md`, `README.md`.
   - **Verification:** the diff of the moved text holds only the heading levels and the link paths.
     A search finds no link to `fields.md#rich-text` or to an anchor of a moved section. `yarn
     format:check` passes.

2. **P3k.2 - The page's order**
   - **Outcome:** the page opens with one sentence on what it covers and what it leaves to "Rendering
     rich text". Its sections follow "Rich text docs (3k)": the field, then Features, where a field's
     features come from, when they stop Medusa from starting, links, the Markdown shortcuts, full
     screen, the Markdown view and moving paragraphs, then turning an existing field into rich text,
     then when the server refuses a document. A sentence is rewritten only where the new order breaks
     it.
   - **Areas:** `docs/rich-text.md`.
   - **Verification:** every anchor the page and the other pages link to resolves, every code example
     uses the current exports and config types, and the checks of `codee-technical-writing` and
     `codee-writing-style` pass. `yarn format:check` passes.

**Exit gate of 3k:** the user reads `docs/rich-text.md` on the PR and finds every feature, its factory
and its default in one place, and `docs/fields.md` leads to it.

### Sub-phase 3d - Horizontal rule

**Goal:** a field with `HorizontalRuleFeature()` inserts a horizontal rule, saves it and renders it as
`<hr>` (Proposed Solution, "New features (3c and 3d)", the rule alone).

**Prerequisites:** 3k merged. `@lexical/extension` 0.53.0 moves from `devDependencies` to
`dependencies`, with the user's approval (2026-12-03), and `yarn.lock` stays the same, as it lists a
workspace's dependencies together.

1. **P3d.1 - The feature in `./shared`**
   - **Outcome:** `HorizontalRuleFeature()` and its definition, owning `horizontalrule`, outside the
     defaults. The root may hold a rule, and nothing else may.
   - **Verification:** unit tests: the factory, the definition, a rule refused in a field without the
     feature and inside a paragraph, and taken between two paragraphs.
2. **P3d.2 - Rendering**
   - **Outcome:** the render tree's key `horizontalRule`, an `hr` that holds nothing, built as a line
     break is, and written void by `formatHtml`. `docs/rendering-rich-text.md` lists the key and the
     node.
   - **Verification:** unit tests of the render tree, `formatHtml` and `RichText`.
3. **P3d.3 - The editor**
   - **Outcome:** `HorizontalRuleExtension` in the editor's core, so a stored rule loads in any field.
     The feature's entry brings the theme classes, the plugin's own, its button with the `Minus` icon,
     `INSERT_HORIZONTAL_RULE_COMMAND` for the guard to refuse, and its Markdown, `---`, which
     `@lexical/markdown` does not ship.
   - **Verification:** unit tests: a rule inserted only in a field with the feature, a stored rule
     loaded without it, the button only with the feature, and `---` read back only with it.
4. **P3d.4 - Docs**
   - **Outcome:** the Features table and the Markdown shortcuts of `docs/rich-text.md` hold the rule.
   - **Verification:** the gate passes.

**Exit gate of 3d:** the user inserts a rule in a field with `HorizontalRuleFeature()` in the host,
saves and reloads it, and finds no button in a field on the defaults.

### Sub-phase 4a - The rich text entry

1. **P4a.1 - The renames**
   - **Outcome:** each file whose export changes its name, or which moves into `validate/`, is renamed
     with `git mv`, with only the import paths that keep the build working, in a commit of its own
     (AGENTS.md). `unreadable-node-message.ts` becomes `constants.ts`.
   - **Areas:** `src/shared/rich-text/`, `editor/utils/get-block-type-options.ts`, their tests.
   - **Verification:** `git status --short` shows `R`, not `RM`. `yarn typecheck`,
     `yarn typecheck:admin` and `yarn test:unit` pass.
2. **P4a.2 - The names, the constants and the check's files**
   - **Outcome:** the exports take the names of Settled (2026-12-02) everywhere they are used.
     `constants.ts` holds the shared constants, and `FORMAT_NAMES` and the renderer's bits read
     Lexical's bits from it. `validate/` holds the walk in `validate-document.ts`, and a text node's
     rules, an element's attributes, which features own a node, `pushError` and the check's types in
     files of their own. The Admin's and the renderer's names outside the verb table change too:
     `listBlockTypeOptions`, `$describeBlockType`, `formatBlockTypeLabel`, `isUnorderedListRefused`,
     `isOrderedListRefused`, `buildRenderElement`, `normalizeSnapshotValue`.
   - **Areas:** `src/shared/rich-text/`, `src/lib/`, `src/workflows/cms/`, the rich text field in
     `src/admin/`.
   - **Verification:** the gate passes, with the existing tests unchanged but for their names.
3. **P4a.3 - The entry**
   - **Outcome:** `src/shared/rich-text/index.ts` exports the rich text API, `package.json` maps
     `./shared/rich-text` to it, and `src/shared/index.ts` keeps the sanitizers and the slug only. The
     lint boundary covers the new entry. The docs import from it, and a `minor` changeset lists each
     old name with its new one.
   - **Areas:** `src/shared/`, `package.json`, `eslint.config.ts`, `docs/rendering-rich-text.md`,
     `docs/fields.md`, `docs/store-api.md`, `.changeset/`.
   - **Verification:** the gate passes. After `yalc publish`, a storefront import from the new entry type-check
     in the host.
4. **P4a.4 - The tests the review found missing**
   - **Outcome:** unit tests of `normalizeRichText`, `parseRichTextValues`, `isDocument`,
     `prepareRichTextFeatures`, `$setBlockType` and `$restoreLinkSelection`.
   - **Verification:** `yarn test:unit`.

**Exit gate of 4a:** the gate passes, and the host's storefront renders rich text through the new entry.

## Short Tracker

- `done` - **1a, the probe** (2026-11-17). Lexical 0.53.0 exactly in `dependencies`, a `patch`
  changeset; `RichTextField` with its lazy `richtext-editor.tsx` (**B**, undo), the lint boundary for
  Lexical; admin typecheck, typecheck, lint and format pass. The user's walkthrough in the host: the
  editor shows in a hero's card, bolds and undoes, and its chunk loads only when the card opens. Under
  `yarn dev` the host takes Lexical from the plugin's `node_modules`, with nothing installed in the host
  ([lesson](../../../lessons/yarn-dev-serves-the-plugin-admin-from-its-source.md)); the built bundle's way,
  where a host installs it with the plugin, is checked in Phase 6a of `sub-collections-and-documents`.
  The probe switch is reverted.
- `done` - **1b, the field** (steps approved and exit gate passed 2026-11-17). 735 unit tests and 112
  HTTP tests pass, with typecheck, admin typecheck, lint and format. Beyond the steps: the validation of
  an edit parses a stored rich text; an empty document is `null` in a version too; the fixture change
  moved the callout tests to documents; and the snapshot step compares values with `deepEqualObj`, as a
  `jsonb` snapshot comes back with its keys reordered and made an unchanged document count as changed
  ([lesson](../../../lessons/jsonb-does-not-keep-the-order-of-keys.md)). The host's `image_text.description`
  is `richtext`, its typecheck failing only in `product-variants.spec.ts` as before; the user's
  walkthrough: bold text saved, reloaded, published, an older version restored, and an emptied editor
  stored as `null`; the column holds the document's JSON and a version the document as an object.
- `done` - **1c, the extension API** (2026-11-17). The editor on `LexicalExtensionComposer` with
  `RichTextExtension` and `HistoryExtension`; `@lexical/history` 0.53.0 exactly in `dependencies`, added
  by the user and named in the changeset of 1a; admin typecheck, lint and format pass, no deprecation
  diagnostic is left in `src/`, and nothing imports the legacy plugins. The user's walkthrough in the
  host: the description loads, bolds, undoes and saves as after 1b.
- `done` - **1d, the toolbar** (steps and dependencies approved, exit gate passed 2026-11-17). P1d.2 to P1d.4 done:
  `richtext-field/editor/` with the root extension, the format guard, the selection state, the toolbar,
  the block type menu, the list buttons and the link popover; the lint boundary keeps the folder in the
  editor's lazy chunk. 746 unit tests (the guard on a headless editor, the block type helper), typecheck,
  admin typecheck, lint and format pass, and no deprecation diagnostic is left. Beyond the steps: the
  list and link extensions are always present, the guard and `validateUrl` deciding what is added (see
  Admin); Jest compiles `lexical` and `@lexical/*`, which ship ES modules only; Cmd+K listens to
  `KEY_DOWN_COMMAND`, as `KEY_MODIFIER_COMMAND` is deprecated since Lexical 0.31. P1d.1 done: `@lexical/selection`
  in `dependencies` and `@lexical/extension` in `devDependencies`, both exactly 0.53.0, added by the
  user. The user's walkthrough in the host: headings, a quote,
  both lists and links saved, reloaded and published; `javascript:` refused in the popover; Cmd+U doing
  nothing; undo and redo; with `features: ["bold", "link"]`, only bold and the link shown, Cmd+I doing
  nothing, and a stored heading and list turned back into paragraphs.
- `done` - the review of the day's editor changes (2026-11-17), applied before 1d's commit: the toolbar
  renders a list of controls (`TOOLBAR_CONTROLS`), formats as table entries; `buildFieldEditorExtension`
  and `FeatureGuardExtension` renamed from names that read as Lexical's or as formats only;
  `getBlockTypeOptions` in `block-type-options.ts`; the editor's types in `editor/types.ts`; the toolkit's
  own `RichTextValue` and value check replaced by `src/shared/`'s; `DEFAULT_RICH_TEXT_SETTINGS` in
  `src/shared/`, used by the registry and the editor; the link popover anchored to its button, which
  carries `aria-expanded`; the selection state kept when nothing the toolbar shows changed; the lint
  rule for `./editor/` scoped to the rich text field; "must describe an object" and "an array" in the
  schema message. 747 unit tests, typecheck, admin typecheck, lint and format pass.
- `dropped` - **1e, the paste and the version view**, deferred (user, 2026-11-17) and moved to the main
  spec's Implementation Order (2026-12-09). With it go the editor's smaller additions the review of 1d
  named: nested lists with Tab (`TabIndentationExtension`), arrow keys across the toolbar
  (`useLexicalRovingTabIndexRef`), shortcuts in the buttons' hints, and a button removing the
  formatting a field refuses. Until then a pasted document may need cleaning by hand (Risks).
- `done` - **Phase 2, the store** (exit gate, user, 2026-12-02): the document as an object in the store read is built, with
  `sub-collections-and-documents` 1h - the store answers each `richtext` field as its document
  (`build-store-document.unit.spec.ts`, checked 2026-11-21). The renderers came with
  [sub-storefront-rendering](./2026-11-29-sub-storefront-rendering.md), released in 0.1.3. Left:
  nothing; the user's walkthrough: a storefront renders a page's rich text.
- `done` - **Phase 3, the editor's next additions** (user, 2026-11-29). Its open questions are
  answered (user, 2026-12-01, Settled). 3c is done: P3c.5's walkthrough in the host passes (user,
  2026-12-02), released in 0.2.0. 3b, 3h, 3i, 3j, 3l and 3m pass the user's walkthrough in the host
  (2026-12-03), and 3k its reading. 3d is done (2026-12-03). The deferred 3e, 3f and 3g moved to the
  main spec's Implementation Order (2026-12-09).
- `done` - **closed** (user, 2026-12-09). Every sub-phase but the deferred ones is built and verified.
  1e, 3e, 3f and 3g are items of the main spec's Implementation Order, and a host's blocks are
  [sub-rich-text-blocks](../2026-11-29-sub-rich-text-blocks.md).
- `done` - **3i, the Markdown view.** Its steps are written (2026-12-02), with the two Settled
  groups of 3i. Nothing blocks the view, and a visit to it is one undo step. The view is an action in
  `admin.actions`, off by default, and the toolbar and the menu take `EditorItem`. The review of the
  steps (author, not independent, 2026-12-02) is applied: no selection after a conversion, the reason
  for `DropdownMenu` over `ActionMenu`, the conversion's history tags tested in its own functions, the
  text area's padding, height and read-only state. The user approved the steps (2026-12-02).
- `done` - 3i / P3i.1 (2026-12-02). `MarkdownViewAction()`, the action types and an empty
  `DEFAULT_ACTIONS` are in `src/shared/rich-text/actions/` and `types/action.ts`, exported from the
  package root and `./shared/rich-text`. `prepareRichTextActions` resolves `richText.admin.actions` and
  a field's `admin.actions`, and `buildFieldConfig` hands the actions to the toolkit's
  `RichTextEditorSettings`. Beyond the step: `ACTION_KEYS`, the keys the registry checks against, as no
  definition table holds them on the server. The gate passes, with 1321 unit tests.
- `done` - 3i / P3i.2 (2026-12-02). `MARKDOWN_EXPORT_TRANSFORMERS`, `listMarkdownViewTransformers`,
  `openMarkdownView` and `applyMarkdown` in `richtext-editor/markdown-view/`, both updates `discrete`, so
  the text area and the document change together. Eight unit tests, six of them on a headless editor.
  Found on the way: `HistoryExtension` is off where there is no `window`, so the test turns it on
  ([lesson](../../../lessons/lexical-history-is-off-where-there-is-no-window.md)); and in a field with
  `italic` but not `bold`, `**bold**` turns into plain text rather than staying as its Markdown. The gate
  passes, with 1329 unit tests.
- `done` - 3i / P3i.3 (2026-12-02). The rename in a commit of its own, then `EditorItem`,
  `EditorItemProps`, `EditorItemContext` and `EDITOR_ITEMS`. `Toolbar` renders the shown items of
  `placement: "toolbar"` and disables each through `isItemDisabled`. `EditorViewContext` and
  `useEditorViewState` hold the view, rich text only until P3i.4. Full screen declares both views and
  `readOnly`. The gate passes, with 1333 unit tests. Left: the toolbar checked in the host, which the
  exit gate's walkthrough covers.
- `done` - 3i / P3i.4 to P3i.6 (2026-12-02). `MarkdownView` shows the text area in place of the hidden
  `ContentEditable`, with `useTextAreaHeight`, and `FOCUSABLE_SELECTOR` takes the text area. The toolbar
  ends with `ActionsMenu`, which renders the `placement: "actions"` items, and `MarkdownViewMenuItem` opens
  and leaves the view. The labels are "Actions", "Edit as Markdown" and "Edit as rich text", "Akcje",
  "Edytuj jako Markdown" and "Edytuj jako tekst sformatowany". `docs/fields.md` has "Markdown view",
  and a `patch` changeset names `MarkdownViewAction()` and `admin.actions`. Beyond the steps: the menu
  is rendered by the toolbar rather than listed as an item, which spares `EDITOR_ITEMS` a cycle of
  imports. The trigger is an `IconButton`, as `ToolbarButton` hands a Radix trigger none of its handlers.
  The test of `EDITOR_ITEMS` stands in for the component folders with `jest.mock`, as Jest compiles no
  `.tsx`. The gate passes, with 1336 unit tests. The user's walkthrough in the host passed
  (2026-12-03).
- `done` - after the naming question (user, 2026-12-02): `openMarkdownView` becomes `formatMarkdown`,
  which only reads, and opening the view calls it and `applyMarkdown` with `HISTORY_PUSH_TAG`. `apply-`
  joins the verb table of `codee-ts-code-conventions`, in codee-skills: a function that writes a value
  into an object with a state of its own, such as an editor.
- `done` - **review of 3i** (author, not independent, 2026-12-02), its findings fixed but the docs'
  (user, 2026-12-02). The gate passes. The findings:
  - Blocker, against Edge Cases: with the view open, a field that turns disabled disables the way back,
    as the Markdown view's item is not `readOnly`. Fixed: `readOnly` also takes a list of views, and the
    item works read-only in the Markdown view.
  - `ACTION_KEYS` is not tied to `RichTextActionKey`. Fixed: it is built from an object that
    satisfies `Record<RichTextActionKey, true>`.
  - `isPlainObject` and the removal of duplicate keys are copied from the features' preparation.
    Fixed: `src/lib/field/is-plain-object.ts` and `list-last-of-each-key.ts`, each with its test.
  - Stale lines on the menu and its trigger under "Editor items" and "The view", and in P3i.5. Fixed.
  - The docs' gaps, `actions` in the editor hints and the start-up errors of actions, go to 3k.
- `done` - **3i committed** (user, 2026-12-02), in seven commits on `feat/rich-text-markdown-view`.
- `done` - **3j / P3j.1 to P3j.3** (user, 2026-12-02). `MarkdownShortcutsFeature()`, `FullScreenFeature()`
  and `DragHandleFeature()` in `src/shared/rich-text/features/`, each with `nodeTypes: []`, in
  `FEATURE_DEFINITIONS` and `DEFAULT_FEATURES` after `link`, exported from the package root and
  `./shared/rich-text`. `buildFieldEditorExtension` adds the shortcut and paste extensions only with
  `markdownShortcuts`, the full-screen item shows only with `fullScreen`, and `RichTextEditor` renders
  the drag handle and its room only with `dragHandle`. A `patch` changeset states the change for a field
  with a list of its own. Beyond the step: the test of P3j.2 checks that the editor holds no shortcut or
  paste extension without the feature, through `getPeerDependencyFromEditor`, rather than typing into a
  headless editor, as the extensions' own tests cover what they do. Neither the demo's nor the first
  host's config sets a list of features, so neither changes. The gate passes, with 1354 unit tests.
  Committed (user, 2026-12-02). The user's walkthrough in the host passed (2026-12-03).
- `done` - **3l, the editor feature registry** / P3l.1 to P3l.5 built (2026-12-03), in one go
  at the user's request, with no commit between the steps. `EDITOR_FEATURES` and `EDITOR_ACTIONS` hold
  one entry per feature and action, and the editor, the toolbar, the guard and the Markdown view gather
  what they bring. `findFeature` is called only in `features/`. The index holds the moves alone,
  through `git mv`, with the import paths that keep the build working, ready for a commit of their own
  before the rest. Beyond the steps: see "Editor feature registry (3l)", "As built". After the
  review's simplifications the gate passes, with 1361 unit tests. `buildEditorTheme()` equals the old `EDITOR_THEME`, `listEditorStyles()` holds
  the old rules, and the link test confirms the link feature's `validateUrl` replaces the core's.
  Committed in two (user, 2026-12-03), the moves first, and merged into `develop` with 3m (PR #31,
  2026-12-03). The user's walkthrough in the host passed (2026-12-03).
- `done` - **3m, the Markdown view as a feature** / P3m.1 to P3m.4 built (2026-12-03), after
  3l's two commits. `MarkdownViewFeature()` is a feature outside the defaults, `EDITOR_FEATURES` holds
  its menu item, and `admin.actions`, its types, its resolution and `EDITOR_ACTIONS` are gone. The index
  holds the move of `features/markdown-view-action/` to `features/markdown-view/` alone, ready for a
  commit of its own. `docs/fields.md` names the feature, and one changeset, `rich-text-editor.md`, takes the place of the
  four of 3b, 3h, 3i and 3j. With the actions gone,
  `listLastOfEachKey` has one caller and moves back into `prepare-rich-text-features.ts`, whose last
  feature of a key wins as before. The gate passes, with 1349 unit tests, as the actions' own tests and
  the helper's went with them. Committed (user, 2026-12-03) and merged into `develop` with 3i, 3j and
  3l (PR #31). `docs/fields.md` then names the four editor tools in its Features table, with a Default
  column, and gains "Full screen", on a branch of its own, so the release does not wait for 3k. The
  user's walkthrough in the host passed (2026-12-03).
- `done` - **3d, the horizontal rule** / P3d.1 to P3d.4 built (2026-12-03), on
  `feat/rich-text-horizontal-rule`, merged into `develop` (PR #34). Render, check and editor follow the line break and the lists:
  `EMPTY_ELEMENTS` maps a line break and a rule to their tags, and `HorizontalRuleExtension` sits in
  the core beside `ListExtension`. The rule's selected outline uses Lexical's `hrSelected` theme key.
  The gate passes, with 1362 unit tests. The user's walkthrough in the host passed (2026-12-03): a rule
  inserted from the button and from `---`, saved and reloaded.
- `done` - **3k, rich text docs** / P3k.1 and P3k.2 built (2026-12-03), on
  `docs/rich-text-page`. `docs/rich-text.md` holds the section `docs/fields.md` had, which keeps a short
  paragraph and a link. The index holds the move alone, its text unchanged but the heading levels and
  one link's path, ready for a commit of its own. The page then opens with what it covers and follows
  "Rich text docs (3k)". After its review the page opens with one sentence without code, which the
  docs site takes as its description, the editor's four tools sit under "The rich text editor", and the
  storefront's section, which only repeated the opening's link, is gone. The user keeps "Rich text" as the page's name,
  to be rebuilt when needed (2026-12-03). The exit gate passed (user, 2026-12-03): the page holds every feature, its factory and its default, and `docs/fields.md` leads to it. In PR #33.
- `done` - 3b / P3b.1 to P3b.3 (2026-12-02). `@lexical/markdown` 0.53.0 is in `dependencies`, added by
  the user. `listMarkdownTransformers` lists the shortcuts of a field's features, with a heading
  transformer of the plugin's own that refuses a level the field does not offer, and no `LINK`.
  `MarkdownShortcutsExtension` registers them in every field's editor. `docs/fields.md` has "Markdown
  shortcuts", and a `patch` changeset names them. The gate passes, with 1303 unit tests, among them a
  headless editor typing `## `, `# `, `> ` and `- `.
- `done` - 3b / P3b.4 (2026-12-02). `MarkdownPasteExtension` takes a paste whose plain text holds
  Markdown and inserts the nodes `$generateNodesFromMarkdownString` builds with the field's
  transformers. The user's walkthrough found `## Siemka` pasted as text, as nearly every source puts
  HTML on the clipboard beside the text: Markdown in the text now wins over HTML when a line starts a
  block shortcut or the text holds `**`, `__`, `~~` or a backtick. Without HTML, several lines or a
  single `*` or `_` count too. A copied page, a copy from a Lexical editor, and a single line without
  Markdown, such as a URL pasted over a selection, stay Lexical's. `docs/fields.md` and the changeset
  name the paste. Five unit tests on a headless editor.
- `done` - 3h / P3h.1 to P3h.3 (2026-12-02). `drag-handle/` renders
  `DraggableBlockPlugin_EXPERIMENTAL` with a `DotsSix` handle and a `bg-ui-fg-interactive` drop line,
  every class one the dashboard holds. `ContentEditable` sits in a `relative` anchor with `pl-8` for the
  handle, the anchor being the centred column in full screen. The handle's label is "Drag to move",
  "Przeciągnij, aby przenieść". `docs/fields.md` has "Moving paragraphs", and a `patch` changeset names
  it. The user's walkthrough passes (2026-12-02). P3h.2, the keyboard move, is dropped after the review
  (user, 2026-12-02).
  `sub-storefront-rendering` 1c, which 3c and 3d need, is released. 3e to 3g stay deferred.
- `done` - 3c / P3c.1 to P3c.4 (2026-12-01). The five features carry `textFormat`, typed by
  `RichTextTextFormatByKey`. They are in the defaults and exported from the package root and
  `./shared`. `validateRichText` refuses subscript with superscript. The editor has the selection
  state, the toolbar's seven formats, and the guard on `textFormat`. Its `style` element draws only
  underline with strikethrough, which no class of the dashboard draws. The render tree has `u`, `s`,
  `sub`, `sup`, and `code`, and both docs pages list them. The gate passes, with 1260 unit tests.
- `done` - review of 3c (2026-12-01), its findings fixed. Underline takes the dashboard's `underline`,
  which `@medusajs/dashboard/css` compiles in. The B and I glyphs use an inline style, as the
  dashboard holds no `font-semibold`, `italic`, or `font-serif`. Refusals name "inline code".
  Subscript with superscript gets one error. Tests check `TEXT_FORMATS` against the definitions and
  run the factories through `prepareRegistry`.
- `done` - second review of 3c (2026-12-02), its findings fixed. The theme gives bold and italic no
  class, as the dashboard holds no `font-semibold` or `italic`: `strong` and `em` draw them. The
  changeset stays a `patch`, and the README's `Upgrading` section is removed, as the changelog
  carries what changes (user, 2026-12-02).
- `done` - **4a, the rich text entry** (user, 2026-12-02). P4a.1 to P4a.4 are built: the
  renames in a commit of their own, the new names, `constants.ts`, the check in `validate/`, the entry
  `./shared/rich-text` with a `minor` changeset, and the six tests the review found missing. The gate
  passes, with 1295 unit tests. Exit gate (user, 2026-12-02): the host's storefront renders rich text
  through the new entry. Released in 0.2.0.
- `done` - review of the rich text domain (2026-12-02), its findings fixed (user, 2026-12-02).
  - Lexical draws bold with italic as `strong` alone, so italic takes the class `cms-rich-text-italic`.
  - The dashboard holds no `list-disc`, `list-decimal` or `last:mb-0`, so the lists and the last
    paragraph take classes of the plugin's own, drawn by `editor/editor-styles.ts`.
  - The editor follows a `disabled` that changes after it mounts.
  - The resolved feature lists, `DEFAULT_RICH_TEXT_FEATURES` included, are typed `readonly`.
  - The changeset's snippet points at the config's `richText.features` only.
  - The spec names the code as it is: `formatPlainText`, `validateRichText(document, settings)`, the
    feature props, the editor's files, the guard without a block type rule, the full-screen button
    without `aria-pressed`, and the renderers of `sub-storefront-rendering` in place of the README's.
  - Features, Config and Contracts show the factories and their props, in place of the feature names,
    `headings` and `linkPolicy` that `sub-rich-text-features` replaced.
- `done` - 3a / P3a.1 and P3a.2 (approved by the user, 2026-12-01): `FullScreenContext` and
  `useFullScreen` in `editor/hooks/use-full-screen.ts`, `FullScreenButton` last in `TOOLBAR_CONTROLS`,
  the wrapper switching between the card and `fixed inset-0 z-50`, the label in its own slot, the text
  in a scrolling `max-w-[720px]` column, and `z-50` on the link popover and the block type menu.
  `useFullScreenEscape` listens on `window` in the capture phase, and `isEscapeInside` decides,
  with its unit test. The labels are in `en.json` and `pl.json`, and a `patch` changeset is added.
  `yarn typecheck`, `yarn typecheck:admin`, `yarn lint`, `yarn format:check` and `yarn test:unit`
  (1219 tests) pass.
- `done` - P3a.3 (user, 2026-12-01): in the host under `yarn dev`, in a document's Drawer, a block's
  stacked modal and on the document page, full screen covers the window and the dashboard's shell, and
  text typed before and after a switch undoes in one history. Escape closes full screen and leaves the
  Drawer open, and with the link popover open, it closes the popover first. The link popover and the
  block type menu show above the layer, and a disabled field opens read-only. Inside the Drawer, full
  screen fills the window, so the fallback of Risks is not needed. 3a is done.
- `done` - review of 3a (author, not independent, 2026-12-01), its findings fixed: Tab and Shift+Tab
  loop inside full screen (`useFullScreenFocusLoop`, `findLoopedFocus` with its unit test), the layer a
  modal dialog named after the field, no `aria-pressed` beside the button's changing name, the state in
  `useFullScreenState`, a plain error outside the editor's context, no close on an IME's Escape, and
  "Otwórz pełny ekran" in Polish. The user checked Tab and Shift+Tab in the host (2026-12-01).
- `done` - the review of Phase 3 (`codee-spec-writing`, `codee-spec-review-medusa`, 2026-11-29), its
  findings applied: the popovers above the full-screen layer, the classes a host's Admin holds, the
  blocks' new sub-spec, `patch` changesets, Payload's keys as Open Question 6, the rendering after
  `sub-storefront-rendering` 1c. Not an independent review.
- `done` - A block's `repeaters` became `areas` in [sub-block-areas](../2026-11-23-sub-block-areas.md)
  (2026-11-23); the steps above keep `repeaters` as built.
- `done` - after the review of 3h (user, 2026-12-02): the handle is `DragHandle` in `drag-handle/`, and
  the docs, the label's key and the changeset leave out "block", which names a CMS block in this
  plugin. Each component of the rich text field has a folder of its own with an `index.ts`, as
  `codee-medusa-admin-dashboard` now asks from the start: `editor-placeholder`, `editable-plugin`,
  `toolbar-button`, `format-buttons`, `full-screen-button`, `history-buttons` and `list-buttons`.
