# Mostra Admin UI

`@mostrajs/admin-ui`

The form fields, form layouts and media inputs that the Mostra plugins use in the Medusa v2 Admin. It is a library of React components, not a Medusa plugin, so there is nothing to register in `medusa-config.ts`.

You get it with [`@mostrajs/cms`](https://www.npmjs.com/package/@mostrajs/cms). Install it yourself only to build a form of your own with it. Below 1.0, a minor version can change the exports.

## Features

- One component, `ManagerFormField`, that draws a field from its config: text, number, select, combobox, date, media and others
- Form layouts with rows, groups, collapsibles and tabs, with a count of errors on each tab and closed collapsible
- A field for blocks that an editor adds, orders and opens
- Media inputs with upload and a library, over a source that you give
- Inputs of your own beside the built-in ones, through `FieldInputsProvider`
- Texts in English and Polish

## Compatibility

- Medusa: `^2.22.7`
- Node.js: `>=22.22.0`

## Installation

```bash
npm install @mostrajs/admin-ui
# or
yarn add @mostrajs/admin-ui
```

With pnpm, also add the packages that the form below imports, in the versions of your `@medusajs/dashboard`. For Medusa 2.22.7, run `pnpm add react-hook-form@7.83.0 @hookform/resolvers@6.0.0 zod@4.6.6`. The fields read the form through the dashboard's `react-hook-form`, so a second version of it breaks them.

## Basic setup

Register the texts in your Admin, in `src/admin/i18n/index.ts`. A project with `@mostrajs/cms` has them already.

```typescript
import { formFieldsResources } from "@mostrajs/admin-ui/i18n"
import { MANAGER_FORM_FIELDS_I18N_NS } from "@mostrajs/admin-ui/shared"

export default {
  en: { [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.en },
  pl: { [MANAGER_FORM_FIELDS_I18N_NS]: formFieldsResources.pl },
}
```

### A complete form

This page creates a customer group through Medusa's own API. Save it as `src/admin/routes/new-customer-group/page.tsx`:

```tsx
import { zodResolver } from "@hookform/resolvers/zod"
import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Form } from "@medusajs/dashboard/components"
import Medusa from "@medusajs/js-sdk"
import { Button, Container, toast } from "@medusajs/ui"
import {
  type ManagerFormFieldConfig,
  ManagerFormFields,
  ManagerFormFieldType,
} from "@mostrajs/admin-ui"
import { useForm } from "react-hook-form"
import { z } from "zod"

const sdk = new Medusa({ baseUrl: "/", auth: { type: "session" } })

const schema = z.object({
  group: z.object({
    name: z.string().min(1, "Enter a name"),
    note: z.string(),
  }),
})

type FormValues = z.infer<typeof schema>

const FIELDS: ManagerFormFieldConfig[] = [
  {
    type: ManagerFormFieldType.TEXT,
    name: "name",
    label: "Name",
    required: "always",
  },
  { type: ManagerFormFieldType.TEXTAREA, name: "note", label: "Note" },
]

const CustomerGroupPage = () => {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { group: { name: "", note: "" } },
  })

  const handleSubmit = form.handleSubmit(async ({ group }) => {
    try {
      await sdk.admin.customerGroup.create({
        name: group.name,
        metadata: { note: group.note },
      })
      toast.success("Customer group created")
      form.reset()
    } catch (error) {
      toast.error((error as Error).message)
    }
  })

  return (
    <Container>
      <Form {...form}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-y-4">
          <ManagerFormFields form={form} basePath="group" fields={FIELDS} />
          <Button type="submit" isLoading={form.formState.isSubmitting}>
            Create
          </Button>
        </form>
      </Form>
    </Container>
  )
}

export const config = defineRouteConfig({ label: "New customer group" })

export default CustomerGroupPage
```

- **`Form`** of the dashboard goes around the fields, as they read the form from it. `RouteFocusModal.Form` and `RouteDrawer.Form` do the same in a modal.
- **`basePath`** is the key of the form's values that has the fields.
- **`required`** only sets the label. The schema decides whether a value is required.

### Media fields

A `media` field, such as `{ type: "media", name: "image", label: "Image", media: { reference: "url", accept: ["image/*"] } }`, throws an error without `MediaFieldsProvider` around the form. The provider takes the source of the files, the form's records, and `stacksOnRouteModal`, which is `true` in a route modal. A chosen file has a temporary `pending:` value until you upload it. So call `await uploadPending(group)` first in your submit, and send the values it returns. It returns `undefined` when a file fails, and the field then shows why.

```tsx
// Outside the component. This source uploads only, with no library to search.
const MEDIA_SOURCE: MediaSource = {
  maxFileSize: 1024 * 1024,
  searchable: false,
  pageSize: 10,
  useList: () => ({ isPending: false, error: null }),
}

// In the component, after useForm. Give both to MediaFieldsProvider, as source and records.
const records = useMediaRecordStore([])
const { uploadPending } = usePendingMediaUpload({
  form,
  basePath: "group",
  records,
  upload: async (file) => {
    const { files } = await sdk.admin.upload.create({ files: [file] })
    return files[0]
  },
})
```

### Inputs of your own

A field of a type that has no built-in input, such as rich text, takes its input from a provider around the form:

```tsx
import { FieldInputsProvider } from "@mostrajs/admin-ui"

const INPUTS = { color: ColorInput }

<FieldInputsProvider inputs={INPUTS}>{children}</FieldInputsProvider>
```

`ColorInput` gets the props of the type `ManagerFormInputProps`. Without an input for its type, the field shows a message and keeps its value.

## Exports

- `@mostrajs/admin-ui` - the components, the hooks and their types, for an Admin
- `@mostrajs/admin-ui/shared` - helpers without React, such as `matchesMimeType`, for an Admin and a server
- `@mostrajs/admin-ui/i18n` - `formFieldsResources`, the texts in English and Polish

## License

MIT

## Author

Codee Team - [https://codee.dev](https://codee.dev)
