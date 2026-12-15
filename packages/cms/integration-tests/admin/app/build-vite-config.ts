import path from "path"

/** The package's folder. */
const PACKAGE_DIR = path.join(__dirname, "../../..")

/**
 * Builds what the tests add to the Admin's Vite config. Vite looks for the packages of the whole Admin when
 * it starts. Left to itself, it finds those of a lazy part, such as the rich text editor, when a page first
 * opens it, and then reloads the page in the middle of a test.
 *
 * @returns The options, over Medusa's own.
 */
export const buildViteConfig = () => ({
  // Apart from the cache of any other Vite that runs in the package.
  cacheDir: path.join(PACKAGE_DIR, "integration-tests/admin/.output/vite"),
  optimizeDeps: {
    entries: [
      path.join(PACKAGE_DIR, "src/admin/**/*.{ts,tsx}"),
      `!${path.join(PACKAGE_DIR, "src/admin/**/__tests__/**")}`,
    ],
  },
})
