import { defineConfig } from "eslint/config"
import medusa from "@medusajs/eslint-plugin"

type ImportPattern = {
  regex: string
  message: string
  allowTypeImports?: boolean
}

const EDITOR_FILES = "src/admin/editor/**/*.{ts,tsx}"
const SHARED_FILES = "src/shared/**/*.ts"

// The renderers for a framework, each an entry of its own that builds on the rest of src/shared/.
const RENDERER_FILES = "src/shared/renderers/**/*.{ts,tsx}"

// Lexical loads in a chunk of its own when a rich text field first shows. One static import elsewhere would
// load it with every Admin page, on the server or in a storefront.
const LEXICAL_BOUNDARY: ImportPattern[] = [
  {
    regex: "^(lexical|@lexical/.*)$",
    message:
      "Only src/admin/editor/ imports Lexical. cell-renderers.tsx loads that folder lazily.",
  },
  {
    regex: "(^|/)editor(/.*)?$",
    message:
      "Import nothing of src/admin/editor/ statically. cell-renderers.tsx loads the editor with import().",
  },
]

// src/shared/ loads in the Admin, on the server and in a storefront.
const STOREFRONT_BOUNDARY: ImportPattern[] = [
  {
    regex: "^@medusajs/",
    message:
      "src/shared/ loads in a storefront too: it imports nothing of Medusa.",
  },
  {
    regex: "^(\\.\\./)+(lib|admin)(/|$)",
    message:
      "src/shared/ imports nothing of the package's other folders. They import from it.",
  },
  {
    regex: "^@mostrajs/(?!cms(/shared)?$)",
    message:
      "src/shared/ loads in a storefront too: of the Mostra packages it imports only @mostrajs/cms/shared.",
  },
  {
    regex: "^@mostrajs/cms$",
    allowTypeImports: true,
    message:
      "The root of @mostrajs/cms loads Medusa: src/shared/ takes only types from it, through `import type`.",
  },
]

const FRAMEWORK_BOUNDARY: ImportPattern[] = [
  {
    regex: "^react(-dom)?(/.*)?$",
    message:
      "src/shared/ runs in a storefront of any framework: it imports no React. The React renderer is src/shared/renderers/react/.",
  },
  {
    regex: "(^|/)renderers/",
    message:
      "src/shared/ imports no renderer for a framework: each is an entry of its own that builds on src/shared/.",
  },
]

/**
 * Builds the rule that refuses imports matching the patterns. ESLint keeps one setting per rule and
 * file, so each file gets every pattern that applies to it from one block.
 *
 * @param patterns - The patterns to refuse.
 * @returns The rule's setting.
 */
const restrictImports = (patterns: ImportPattern[]) => ({
  "no-restricted-imports": ["error", { patterns }] as [
    "error",
    { patterns: ImportPattern[] },
  ],
})

export default defineConfig([
  ...medusa.configs.recommended,
  {
    files: ["src/lib/**/*.ts"],
    rules: {
      // The contract of the CMS asks an editor for a plain Error, which the CMS turns into a config error.
      "@medusajs/use-medusa-error-not-generic-error": "off",
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: [EDITOR_FILES, SHARED_FILES, RENDERER_FILES],
    rules: restrictImports(LEXICAL_BOUNDARY),
  },
  {
    files: [SHARED_FILES],
    ignores: [RENDERER_FILES],
    rules: restrictImports([
      ...LEXICAL_BOUNDARY,
      ...STOREFRONT_BOUNDARY,
      ...FRAMEWORK_BOUNDARY,
    ]),
  },
  {
    files: [RENDERER_FILES],
    rules: restrictImports([...LEXICAL_BOUNDARY, ...STOREFRONT_BOUNDARY]),
  },
])
