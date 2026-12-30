import { defineConfig } from "eslint/config"
import medusa from "@medusajs/eslint-plugin"

// Any plugin builds its forms on this package, so it imports none of them.
const PACKAGE_BOUNDARY = {
  regex: "^@mostrajs/",
  message:
    "@mostrajs/admin-ui is the base the Mostra plugins build on: it imports none of them.",
}

// src/shared/ also loads on a server and in a unit test.
const SHARED_BOUNDARY = [
  {
    regex: "^(react(-dom)?|react-hook-form|react-i18next)(/.*)?$",
    message: "src/shared/ loads on a server too: it imports no React.",
  },
  {
    regex: "^@medusajs/",
    message: "src/shared/ loads on a server too: it imports nothing of Medusa.",
  },
]

// The deepest folder whose files are checked for an import that leaves src/shared/, counted in folders below it.
const MAX_SHARED_DEPTH = 7

/**
 * Builds the selectors that refuse a dynamic import or an `import("...")` type of the same modules as a pattern,
 * as `no-restricted-imports` reads only static imports.
 *
 * @param pattern - The pattern to refuse.
 * @returns The selectors with the pattern's message.
 */
const buildDynamicImportSelectors = ({
  regex,
  message,
}: {
  regex: string
  message: string
}) => {
  // A selector ends its regex at the first slash that is not escaped.
  const source = regex.replaceAll("/", "\\/")

  return [
    { selector: `ImportExpression[source.value=/${source}/]`, message },
    { selector: `TSImportType[source.value=/${source}/]`, message },
  ]
}

/**
 * Builds the rules that refuse imports matching the patterns, dynamic ones included. ESLint keeps one setting
 * per rule and file, so each file gets every pattern that applies to it from one block.
 *
 * @param patterns - The patterns to refuse.
 * @returns The settings of the rules.
 */
const restrictImports = (patterns: { regex: string; message: string }[]) => ({
  "no-restricted-imports": ["error", { patterns }] as [
    "error",
    { patterns: typeof patterns },
  ],
  "no-restricted-syntax": [
    "error",
    ...patterns.flatMap(buildDynamicImportSelectors),
  ] as ["error", ...{ selector: string; message: string }[]],
})

// The files of src/shared/ at each depth, as a path's `../` count tells whether it leaves the folder.
const SHARED_CONFIGS = Array.from(
  { length: MAX_SHARED_DEPTH + 1 },
  (_, depth) => ({
    files: [`src/shared/${"*/".repeat(depth)}*.{ts,tsx}`],
    rules: restrictImports([
      PACKAGE_BOUNDARY,
      ...SHARED_BOUNDARY,
      {
        regex: `^(?:\\.\\./){${depth}}\\.\\.(?:/|$)`,
        message:
          "src/shared/ imports nothing of the package's other folders; they import from it.",
      },
    ]),
  })
)

export default defineConfig([
  { ignores: ["dist/**"] },
  ...medusa.configs.recommended,
  {
    // The package has no API route, so none of its errors becomes an HTTP status.
    files: ["src/**/*.{ts,tsx}"],
    rules: { "@medusajs/use-medusa-error-not-generic-error": "off" },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/shared/**"],
    rules: restrictImports([PACKAGE_BOUNDARY]),
  },
  {
    files: ["src/shared/**/*.{ts,tsx}"],
    rules: restrictImports([PACKAGE_BOUNDARY, ...SHARED_BOUNDARY]),
  },
  ...SHARED_CONFIGS,
])
