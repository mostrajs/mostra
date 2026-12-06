# Rich text editor

This page shows the tools of the rich text editor: formatting, links, Markdown, full screen, and moving paragraphs. A field shows only the tools its collection allows, so yours may show fewer than this page lists.

## Toolbar

The toolbar starts with **Undo** and **Redo**. Then come the tools the field allows:

- **Block type** turns the selected text into a **Paragraph**, a heading, such as **Heading 2**, or a **Quote**.
- **Bold**, **Italic**, **Underline**, **Strikethrough**, **Inline code**, **Subscript**, and **Superscript** format the selected text.
- **Bulleted list** and **Numbered list** turn the selected paragraphs into a list.
- **Horizontal rule** adds a line between two blocks of text.
- **Link** adds a link to the selected text.

A tool also shows while your cursor sits in formatting the field no longer allows, such as an old heading, so you can remove it.

## Links

Select the text, then click **Link**, or press Cmd+K, or Ctrl+K on Windows. Type the address in **URL**, and tick **Open in a new tab** if you want one. Then click **Apply**. **Remove link** takes the link away and keeps the text.

The field checks the address when you save. An address the field does not take is refused at the field, with a message that says which addresses it takes.

## Markdown shortcuts

Type Markdown, and the editor turns it into formatting the field allows:

| You type | You get |
|---|---|
| `# ` to `###### ` at the start of a line | a heading of that level |
| `> ` | a quote |
| `- `, `* ` or `+ ` | a bulleted list |
| `1. ` | a numbered list |
| `---`, `***` or `___` alone on a line | a horizontal rule |
| `**text**` or `__text__` | bold text |
| `*text*` or `_text_` | italic text |
| `***text***` or `___text___` | bold italic text |
| `~~text~~` | struck-through text |
| `` `text` `` | inline code |

Markdown you paste turns the same way. When you copy from a web page, the editor keeps the page's own formatting instead. It reads Markdown only when a line starts with a shortcut or the text holds paired marks, such as `**`. A shortcut the field does not allow stays as you typed it. A link has no shortcut: add it with **Link**.

## Full screen

**Open full screen** lays the editor over the whole Admin, with the field's label above the toolbar. **Close full screen**, or Escape, brings it back. It works in a field you cannot edit, too, so you can read a long text at full size.

## Markdown view

When the field offers it, open **Actions** at the end of the toolbar and pick **Edit as Markdown**. The text shows as Markdown, and every change you make turns back into rich text at once. So saving stores the same text in either view. In this view, the other toolbar tools are off, and full screen still works. **Edit as rich text** leads back.

- **Underline, subscript, and superscript** have no Markdown. When the view opens, their text stays and the formatting goes. **Undo**, back in rich text, brings the formatting back.
- **Formatting the field does not allow** stays as its Markdown, such as `## Title` in a field without headings.
- **A link** is written as `[text](url)`, and the field checks its address when you save.

## Moving paragraphs

Point at a paragraph, a heading, a list, or a quote, and a handle, **Drag to move**, shows on its left. Drag it above or below another. A list moves whole. The handle does not show in a field you cannot edit, or in the Markdown view.
