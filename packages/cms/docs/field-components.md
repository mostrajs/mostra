# Field components

This page explains how to replace the input of a field with a component of your own, and how that component reads the document. The config of a field is in [Fields](./fields.md).

## Adding a component

When the plugin cannot draw what a field needs, you draw it yourself. Examples are a product picked after a category, and a link with a switch that depends on the page. A field component is a React component in your Admin. You register it under a name, and a [layout node](#layout-node) attaches it to one field or several.

Inside the component, everything is yours: as many inputs as you like, and data fetched however you like. The component writes one value per field, of the type of that field. When the document is saved, the plugin checks each value as it checks any other field. So a component never holds a new kind of data.

1. Register the component in the file that registers your [options hooks](./options/hooks.md#writing-a-hook). Give it a loader, so that the Admin imports the component when a form first shows it, not when the Admin starts:

   ```ts
   // src/admin/cms/cms-extensions.ts
   import { defineFieldComponent } from "@mostrajs/cms/admin-extensions"

   defineFieldComponent("cta-link", {
     load: () =>
       import("./cta-link.js").then((module) => ({
         default: module.CtaLink,
       })),
   })
   ```

2. Attach the component in the layout. It goes wherever a field can go, in a section, a tab, a collapsible, or a group:

   ```ts
   {
     type: "collapsible",
     label: "Link",
     fields: [
       {
         type: "component",
         component: "cta-link",
         fields: ["cta_href", "cta_external"],
       },
     ],
   }
   ```

3. Write the component. It receives each field under the key of that field. It draws each field with the dashboard's own `Form` parts. The `name` of the field binds each part to the document form:

   ```tsx
   // src/admin/cms/cta-link.tsx
   import {
     type FieldComponentProps,
     useDocumentValue,
   } from "@mostrajs/cms/admin-extensions"
   import { Form } from "@medusajs/dashboard/components"
   import { Input, Switch } from "@medusajs/ui"

   export const CtaLink = ({
     fieldConfigs,
     inputProps,
     disabled,
   }: FieldComponentProps<"cta_href" | "cta_external">) => {
     const title = useDocumentValue((document) => document.fields.title)
     const isOffer =
       typeof title === "string" && title.toLowerCase().includes("offer")

     return (
       <div className="flex flex-col gap-y-4">
         <Form.Field
           name={inputProps.cta_href.name}
           render={({ field }) => (
             <Form.Item>
               <Form.Label optional={!fieldConfigs.cta_href.required}>
                 {fieldConfigs.cta_href.label}
               </Form.Label>
               <Form.Control>
                 <Input
                   {...field}
                   value={field.value ?? ""}
                   disabled={disabled}
                 />
               </Form.Control>
               <Form.ErrorMessage />
             </Form.Item>
           )}
         />
         {!isOffer && (
           <Form.Field
             name={inputProps.cta_external.name}
             render={({ field: { value, onChange, ...field } }) => (
               <Form.Item>
                 <div className="flex items-center gap-x-3">
                   <Form.Control>
                     <Switch
                       {...field}
                       checked={value === true}
                       onCheckedChange={onChange}
                       disabled={disabled}
                     />
                   </Form.Control>
                   <Form.Label>{fieldConfigs.cta_external.label}</Form.Label>
                 </div>
                 <Form.ErrorMessage />
               </Form.Item>
             )}
           />
         )}
       </div>
     )
   }
   ```

   `Form.ErrorMessage` shows only the error of the field itself. In a node of several fields, a field that holds a list, such as a `text_list`, can also have an error on one of its items. Show the error of such a field from `errors` instead:

   ```tsx
   {errors.keywords && (
     <Hint variant="error">{errors.keywords}</Hint>
   )}
   ```

   `Hint` comes from `@medusajs/ui`.

### `defineFieldComponent(name, component)`

Registers a component under the name that a layout node gives in `component`. The second argument is either a loader or the component itself:

- **A loader**, `{ load }` - `load` resolves to a module whose default export is the component, the shape that `React.lazy` takes. The Admin imports the module when a form first shows the node.
- **The component itself** - `defineFieldComponent("cta-link", CtaLink)`. When you pass a small component this way, the editor does not see `Loading` for a moment.

Names that start with `mostra:` belong to the plugin. `defineFieldComponent` does not register such a name, and the browser's console says why.

> [!NOTE]
> The loader imports a `.js` path because the Node16 module resolution of the Admin requires it for a dynamic import. Vite resolves that path to the `.tsx` source.

### Layout node

- **`type`** (`"component"`) - Marks the node as a field component.
- **`component`** (string) - The name that the component is registered under.
- **`fields`** (`string[] or Record<string, string>`) - The fields that the component edits.
- **`label`** (ConfigText, optional) - A header over a node of several fields.
- **`description`** (ConfigText, optional) - A text under the header, shown only when the node has a `label`.

`fields` takes one of two forms:

- **A list**, `fields: ["cta_href", "cta_external"]` - the component receives each field under the name of that field.
- **An object**, `fields: { color: "brand_color" }` - maps the keys of the component to fields, so that one component can edit fields with different names.

What the plugin draws around the component depends on how many fields the node holds:

- **A node of one field** looks like the field. The plugin draws the label, the description, and the error of the field around the component.
- **A node of several fields** shows a header when it has a `label`. The component draws every input, label, and error of its fields.

### Component props

`values`, `fieldConfigs`, `errors`, and `inputProps` are records with one entry per key, and `onChange` and `onBlur` take a key. `FieldComponentProps<"cta_href" | "cta_external">` types the keys, so a typo fails the typecheck:

- **`values`** (`Record<key, unknown>`) - The stored value of each field, as the type of the field holds it.
- **`onChange`**, **`onBlur`** (function) - `onChange(key, value)` writes a field and `onBlur(key)` marks it as touched, for a component that does not use `Form.Field`.
- **`fieldConfigs`** (`Record<key, object>`) - The config of each field, shaped as below.
- **`errors`** (`Record<key, string | undefined>`) - The error message of each field. For a field that holds a list, it is the message of the list itself, or else the first one of its items.
- **`inputProps`** (`Record<key, object>`) - The `name` of each field in the form, and the `id`, `aria-*`, and `ref` to spread on the main input of the field. The label and the error then point at that input, and the form focuses it when saving fails.
- **`disabled`** (boolean) - Whether to draw the inputs disabled. It is `true` when the plugin disabled one of the fields, and while a save, a publish, or another action on a document runs.

> [!WARNING]
> Always pass `disabled` to your inputs. The plugin locks the form while an action runs, so an editor cannot change a value that is being saved. It cannot lock an input that your component draws.

Each entry of `fieldConfigs` holds:

```ts
{
  label: string
  required?: "always" | "publish" // absent for an optional field
  options?: { value: string; label: string }[]
  multiple?: boolean
  max?: number
}
```

### Display errors

In each of these cases, the rest of the form still works and saves:

- **No component is registered under the name** - the node shows `Unavailable: no component named "<name>" is registered` in place of the component.
- **The component throws, or its loader fails** - the node shows `Could not show this part of the form`.
- **The loader is still running** - the node shows the stored values disabled, with `Loading`.

### Limits

- **No slug, media, `richtext`, or unique field.** A component cannot draw one of these fields, and the config refuses such a node. The plugin draws the input of a slug, a media, or a `richtext` field itself. It checks a unique value against the live documents as the editor types.
- **One value per field.** Whatever a component builds inside, it writes one value of the type of the field. A nested structure has no column to go to, so store a reference to a record of your own instead.

### Component node errors

Each message starts with the section, as in [Section errors](./forms.md#section-errors).

- A node without a component name: `a component node needs the name of a registered component`.
- `fields` that are neither a list nor an object: `component "<name>" lists its fields as names or as keys mapped to names`.
- A node inside a component: `<node> cannot sit in a component`.
- A node with no fields: `component "<name>" lists no fields`.
- A key that maps to no field name: `component "<name>" maps each key it reads to a field name`.
- A field named twice: `component "<name>" names "<field>" twice`.
- A slug, a media, or a `richtext` field: `a component node cannot own the <type> field "<field>", as the CMS draws its input`.
- A unique field: `a component node cannot own the unique field "<field>", as the CMS checks its value as the editor types`.

## Reading the document

A component can read the rest of the document, but never writes it. Two hooks give the component what it needs: `useDocumentValue` for the values, and `useBlockPlace` for where the component sits.

### `useDocumentValue(select)`

Returns what the selector picks from the document. The hook renders the component again only when the picked value changes, compared by content. So typing in another field costs nothing:

```ts
const title = useDocumentValue((document) => document.fields.title)
```

The hook gives the document as `DocumentValue`, a shape made for components rather than the shape the form holds:

```ts
type DocumentValue = {
  fields: Record<string, unknown>
  areas: Record<string, BlockValue[]> // each area's blocks, in order
}

type BlockValue = {
  type: string
  fields: Record<string, unknown>
  areas: Record<string, BlockValue[]>
}
```

Edge cases:

- **In the create form**, `fields` holds only the fields that the form shows.
- **In a form of one section**, such as a singleton's drawer, `fields` and `areas` also hold the other sections, as they were last saved. Before the singleton's first save, those fields hold their [default values](./fields.md#default-values).
- **Outside the plugin's document forms**, `useDocumentValue` throws.

### `useBlockPlace()`

Returns the place of the block that holds the component, as a path from the document down. A component in a block uses it to find its own block:

```json
[
  {
    "area": "sections",
    "index": 2
  }
]
```

For a component on the document's own fields, `useBlockPlace` returns `undefined`.
