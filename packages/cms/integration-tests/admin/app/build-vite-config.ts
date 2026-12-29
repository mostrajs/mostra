import path from "path"
import { buildExtensionsPlugin } from "./utils/build-extensions-plugin"

/** The package's folder. */
const PACKAGE_DIR = path.join(__dirname, "../../..")

/** The source of the rich text editor, whose built Admin imports the same packages. */
const EDITOR_SOURCE_DIR = path.join(PACKAGE_DIR, "../rich-text-lexical/src")

/** The build of the form toolkit, which the Admin imports from the workspace. */
const ADMIN_UI_BUILD_DIR = path.join(PACKAGE_DIR, "../admin-ui/dist/esm")

/** The folder of the components the test app registers, as a host does. */
const EXTENSIONS_DIR = path.join(__dirname, "extensions")

/**
 * Builds what the tests add to the Admin's Vite config. Vite looks for the packages of the whole Admin when
 * it starts. Left to itself, it finds those of a lazy part, such as the rich text editor, when a page first
 * opens it. Then it reloads the page in the middle of a test.
 *
 * The editor imports the built entries of the CMS. They are CommonJS in the workspace, so Vite converts them
 * for the browser only when `include` names them. Vite keeps that copy when the build changes, so `force`
 * makes a new one at each start.
 *
 * The page also loads the components the test app registers, as a host's Admin has its own.
 *
 * @returns The options, over Medusa's own.
 */
export const buildViteConfig = () => ({
  // Apart from the cache of any other Vite that runs in the package.
  cacheDir: path.join(PACKAGE_DIR, "integration-tests/admin/.output/vite"),
  plugins: [
    buildExtensionsPlugin(path.join(EXTENSIONS_DIR, "register-extensions.ts")),
  ],
  optimizeDeps: {
    force: true,
    include: ["@mostrajs/cms/admin-extensions", "@mostrajs/cms/shared"],
    entries: [
      path.join(PACKAGE_DIR, "src/admin/**/*.{ts,tsx}"),
      `!${path.join(PACKAGE_DIR, "src/admin/**/__tests__/**")}`,
      path.join(EXTENSIONS_DIR, "**/*.{ts,tsx}"),
      path.join(EDITOR_SOURCE_DIR, "{admin,shared}/**/*.{ts,tsx}"),
      `!${path.join(EDITOR_SOURCE_DIR, "**/__tests__/**")}`,
      path.join(ADMIN_UI_BUILD_DIR, "**/*.js"),
    ],
  },
})
