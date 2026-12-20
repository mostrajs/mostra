import { defineConfig } from "eslint/config"
import medusa from "@medusajs/eslint-plugin"

const TOOLKIT_FILES = "src/admin/components/**/*.{ts,tsx}"
const RICH_TEXT_FIELD =
  "src/admin/components/manager-form-fields/fields/richtext-field"
// The editor's folder, with the parts it is built from, which only the editor imports.
const RICH_TEXT_EDITOR = [`${RICH_TEXT_FIELD}/richtext-editor/**/*.{ts,tsx}`]

// The form toolkit is the base other plugins take, so it knows nothing of the CMS (main spec D31).
const TOOLKIT_BOUNDARY = {
  regex: "^\\.\\.?/.*\\b(lib|api|workflows|cms)/",
  message:
    "src/admin/components/ is the form toolkit: it imports nothing of the CMS (lib, api, workflows, the cms feature or hooks/api).",
}

const EDITOR_PARTS_MESSAGE =
  "The editor's parts load with richtext-editor.tsx alone; import RichTextField."

// Lexical loads in its own chunk when a rich text field first shows; one static import elsewhere would
// pull it into every Admin page.
const LEXICAL_BOUNDARY = [
  {
    regex: "^(lexical|@lexical/.*)$",
    message:
      "Lexical is imported by richtext-editor.tsx alone, which RichTextField loads lazily.",
  },
  {
    regex: "/richtext-editor$",
    message: "Import RichTextField, which loads the editor lazily.",
  },
  {
    regex: "/richtext-field/richtext-editor/",
    message: EDITOR_PARTS_MESSAGE,
  },
]

// Inside the rich text field, the editor and its parts are `./richtext-editor/`, which RichTextField
// loads lazily.
const LOCAL_EDITOR_BOUNDARY = {
  regex: "^\\./richtext-editor/",
  message: EDITOR_PARTS_MESSAGE,
}

const SHARED_FILES = "src/shared/**/*.ts"

// The rich text renderers for a framework, each an entry of its own that builds on the rest of
// src/shared/: src/shared/rich-text/renderers/<framework>/.
const RENDERER_FILES = "src/shared/rich-text/renderers/**/*.{ts,tsx}"

// The plugin's folders that code a storefront imports never reaches: all but src/shared/. src/types/
// holds only ambient declarations, and a domain's own types/ folder shares its name, so it is not listed.
const SERVER_FOLDERS = "lib|api|workflows|admin|admin-extensions|modules"

// src/shared/ holds the helpers the plugin and the code outside it - a storefront - both use, so it
// imports nothing of Medusa or of the plugin's other folders (main spec D36), and no framework.
const SHARED_BOUNDARY = [
  {
    regex: "^@medusajs/",
    message:
      "src/shared/ loads in a storefront too: it imports nothing of Medusa.",
  },
  {
    regex: `^(\\.\\./)+(${SERVER_FOLDERS})/`,
    message:
      "src/shared/ imports nothing of the plugin's other folders; they import from it.",
  },
  {
    regex: "^react(-dom)?(/.*)?$",
    message:
      "src/shared/ runs in a storefront of any framework: it imports no React. The React renderer is src/shared/rich-text/renderers/react/.",
  },
  {
    regex: "(^|/)renderers/",
    message:
      "src/shared/ imports no renderer for a framework: each is an entry of its own that builds on src/shared/.",
  },
]

// A rich text renderer for a framework loads in a storefront: it builds on the rest of src/shared/ and its
// framework alone.
const RENDERER_BOUNDARY = [
  {
    regex: "^@medusajs/",
    message:
      "A rich text renderer loads in a storefront: it imports nothing of Medusa, only src/shared/ and its framework.",
  },
  {
    regex: `^(\\.\\./)+(${SERVER_FOLDERS})/`,
    message:
      "A rich text renderer builds on src/shared/ alone of the plugin's folders.",
  },
]

// The plugin's own Admin extensions are written as a host writes its own, so a host can copy one: each
// imports from the plugin only the entry a host imports, `@mostrajs/cms/admin-extensions`, and the
// Admin's SDK client, which a host has its own of. The file that registers them is the exception.
const EXTENSION_FILES = "src/admin/extensions/**/*.{ts,tsx}"
const EXTENSION_REGISTRATION = "src/admin/extensions/register-extensions.ts"
const EXTENSION_BOUNDARY = {
  regex: "^(?:\\.\\./)+(?!\\.\\./)(?!admin-extensions$|lib/client$)",
  message:
    "An extension in src/admin/extensions/ imports from the plugin only the admin-extensions entry and lib/client, so a host can copy it.",
}

/**
 * Builds the rule that refuses imports matching the patterns. ESLint keeps one setting per rule and
 * file, so each file gets every pattern that applies to it from one block.
 *
 * @param patterns - The patterns to refuse.
 * @returns The rule's setting.
 */
const restrictImports = (patterns: { regex: string; message: string }[]) => ({
  "no-restricted-imports": ["error", { patterns }] as [
    "error",
    { patterns: typeof patterns },
  ],
})

// A test may import any file of a domain, as it tests the domain's details.
const TEST_FILES = ["**/__tests__/**", "**/*.spec.{ts,tsx}"]

// The domains of src/lib/, a folder each, whose index.ts is the domain's entry. A new domain joins the list,
// so the Admin's boundary covers it.
const LIB_DOMAINS = [
  "area",
  "block",
  "cache",
  "collection",
  "config",
  "document",
  "field",
  "layout",
  "media",
  "media-provider",
  "model",
  "registry",
  "service",
]

// The deepest folder of a domain that the boundaries below cover, counted in `../` from a file to src/lib/.
const MAX_LIB_DEPTH = 7

/**
 * Builds the source of a regex that matches exactly `levels` steps up, `../` each.
 *
 * @param levels - The number of steps up.
 * @returns The regex source.
 */
const formatStepsUp = (levels: number) => `(?:\\.\\./){${levels}}`

// A path that ends in a folder above the file, such as `..` or `../index`: the file's own entry, an
// admin-shared entry it sits in, or the package root.
const OWN_ENTRY_BOUNDARY = {
  regex: "^\\.\\.?(?:/\\.\\.)*(?:/(?:index)?)?$",
  message:
    "A file of src/lib/ imports no entry above it: its own domain's files by their paths, another domain through its entry.",
}

// Code outside src/lib/ reaches a domain through its entry, `lib/<domain>`, or what it shares with the
// Admin, `lib/<domain>/admin-shared`.
const ENTRY_BOUNDARY = {
  regex: "^(?:\\.\\./)+lib/[^/]+/(?!admin-shared$)",
  message:
    "Import a domain of src/lib/ through its entry, lib/<domain>, never a file inside it.",
}

// The package root reaches each domain through its entry.
const ROOT_ENTRY_BOUNDARY = {
  regex: "^\\./[^/]+/",
  message:
    "The package root imports each domain through its entry, ./<domain>, never a file inside it.",
}

// The Admin reaches src/lib/ only through what a domain shares with it, so no code of the server, and
// no Medusa at runtime, loads in the browser. src/admin/lib/ is the Admin's own and keeps other names.
const ADMIN_LIB_BOUNDARY = {
  regex: `(?:^|/)lib/(?:${LIB_DOMAINS.join("|")})(?:/(?!admin-shared$).*)?$`,
  message:
    "The Admin imports src/lib/ only through lib/<domain>/admin-shared, the code a domain shares with it.",
}

/**
 * Builds the boundary of a domain's file at the given depth: another domain only through its entry.
 *
 * @param depth - The number of `../` from the file to src/lib/.
 * @returns The patterns to refuse.
 */
const buildDomainBoundary = (depth: number) => [
  OWN_ENTRY_BOUNDARY,
  {
    regex: `^${formatStepsUp(depth)}(?!\\.\\.(?:/|$))[^/]+/`,
    message:
      "Import another domain of src/lib/ through its entry, ../<domain>, never a file inside it.",
  },
]

/**
 * Builds the boundary of a file in a domain's admin-shared/ at the given depth: its own folder, another
 * domain's admin-shared entry and src/shared/, nothing else.
 *
 * @param depth - The number of `../` from the file to src/lib/.
 * @returns The patterns to refuse.
 */
const buildAdminSharedBoundary = (depth: number) => [
  OWN_ENTRY_BOUNDARY,
  {
    regex: `^${formatStepsUp(depth - 1)}(?!\\.\\.(?:/|$))`,
    message:
      "admin-shared/ loads in the Admin: it imports nothing of the rest of its domain, which runs on the server.",
  },
  {
    regex: `^${formatStepsUp(depth)}(?!\\.\\.(?:/|$))(?![^/]+/admin-shared$)`,
    message:
      "admin-shared/ imports another domain only through its admin-shared entry, ../<domain>/admin-shared.",
  },
  {
    regex: `^${formatStepsUp(depth + 1)}(?!\\.\\.(?:/|$))(?!shared/)`,
    message:
      "admin-shared/ imports nothing of the plugin's other folders but src/shared/.",
  },
  {
    regex: `^${formatStepsUp(depth + 2)}`,
    message: "admin-shared/ imports nothing outside src/.",
  },
]

// admin-shared/ loads in the Admin, so it takes only types from Medusa, which the build erases.
const MEDUSA_RUNTIME_MESSAGE =
  "admin-shared/ loads in the Admin: it takes only types from Medusa, through `import type`."
const MEDUSA_RUNTIME_BOUNDARY = {
  "no-restricted-syntax": [
    "error",
    ...[
      'ImportDeclaration[importKind="value"]',
      'ExportNamedDeclaration[exportKind="value"]',
      'ExportAllDeclaration[exportKind="value"]',
    ].map((selector) => ({
      selector: `${selector}[source.value=/^@medusajs/]`,
      message: MEDUSA_RUNTIME_MESSAGE,
    })),
  ] as ["error", ...{ selector: string; message: string }[]],
}

/**
 * Lists the depths a boundary of src/lib/ covers, from the shallowest to `MAX_LIB_DEPTH`.
 *
 * @param shallowest - The depth of a file at the top of the folder.
 * @returns The depths.
 */
const listLibDepths = (shallowest: number) =>
  Array.from(
    { length: MAX_LIB_DEPTH - shallowest + 1 },
    (_, index) => shallowest + index
  )

/**
 * Builds the glob of the files a given number of folders below a folder of src/lib/.
 *
 * @param folder - The glob of the folder, such as `src/lib/*`.
 * @param levels - The number of folders between it and the files.
 * @returns The glob.
 */
const formatDepthGlob = (folder: string, levels: number) =>
  `${folder}/${"*/".repeat(levels)}*.{ts,tsx}`

// A domain's files at each depth, apart from admin-shared/, as a path's `../` count tells whether it
// leaves the domain.
const DOMAIN_CONFIGS = listLibDepths(1).map((depth) => ({
  files: [formatDepthGlob("src/lib/*", depth - 1)],
  ignores: ["src/lib/*/admin-shared/**", ...TEST_FILES],
  rules: restrictImports([...LEXICAL_BOUNDARY, ...buildDomainBoundary(depth)]),
}))

// The files of each admin-shared/ at each depth.
const ADMIN_SHARED_CONFIGS = listLibDepths(2).map((depth) => ({
  files: [formatDepthGlob("src/lib/*/admin-shared", depth - 2)],
  ignores: TEST_FILES,
  rules: {
    ...MEDUSA_RUNTIME_BOUNDARY,
    ...restrictImports([
      ...LEXICAL_BOUNDARY,
      ...buildAdminSharedBoundary(depth),
    ]),
  },
}))

export default defineConfig([
  ...medusa.configs.recommended,
  {
    files: [TOOLKIT_FILES],
    ignores: RICH_TEXT_EDITOR,
    rules: restrictImports([TOOLKIT_BOUNDARY, ...LEXICAL_BOUNDARY]),
  },
  {
    files: RICH_TEXT_EDITOR,
    rules: restrictImports([TOOLKIT_BOUNDARY]),
  },
  {
    files: [`${RICH_TEXT_FIELD}/*.{ts,tsx}`],
    ignores: RICH_TEXT_EDITOR,
    rules: restrictImports([
      TOOLKIT_BOUNDARY,
      ...LEXICAL_BOUNDARY,
      LOCAL_EDITOR_BOUNDARY,
    ]),
  },
  {
    files: [SHARED_FILES],
    ignores: [RENDERER_FILES],
    rules: {
      // A type from the plain `zod` package, which the build erases, keeps the framework out of a storefront.
      "@medusajs/zod-import-source": "off",
      ...restrictImports([...LEXICAL_BOUNDARY, ...SHARED_BOUNDARY]),
    },
  },
  {
    files: [RENDERER_FILES],
    rules: restrictImports([...LEXICAL_BOUNDARY, ...RENDERER_BOUNDARY]),
  },
  {
    files: [EXTENSION_FILES],
    ignores: [EXTENSION_REGISTRATION],
    rules: restrictImports([...LEXICAL_BOUNDARY, EXTENSION_BOUNDARY]),
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [TOOLKIT_FILES, SHARED_FILES, RENDERER_FILES, EXTENSION_FILES],
    rules: restrictImports(LEXICAL_BOUNDARY),
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [
      "src/lib/**",
      "src/admin/**",
      "src/admin-extensions/**",
      SHARED_FILES,
      RENDERER_FILES,
      ...TEST_FILES,
    ],
    rules: restrictImports([...LEXICAL_BOUNDARY, ENTRY_BOUNDARY]),
  },
  {
    files: ["src/admin/**/*.{ts,tsx}", "src/admin-extensions/**/*.{ts,tsx}"],
    ignores: [TOOLKIT_FILES, EXTENSION_FILES, ...TEST_FILES],
    rules: restrictImports([...LEXICAL_BOUNDARY, ADMIN_LIB_BOUNDARY]),
  },
  {
    files: [EXTENSION_REGISTRATION],
    rules: restrictImports([...LEXICAL_BOUNDARY, ADMIN_LIB_BOUNDARY]),
  },
  {
    files: ["src/lib/index.ts"],
    rules: restrictImports([...LEXICAL_BOUNDARY, ROOT_ENTRY_BOUNDARY]),
  },
  ...DOMAIN_CONFIGS,
  ...ADMIN_SHARED_CONFIGS,
])
