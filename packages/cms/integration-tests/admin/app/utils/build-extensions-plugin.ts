/** What Vite gives the plugin of the page it serves, as far as the plugin reads it. */
type PageContext = { server?: { config: { base: string } } }

/**
 * Builds the Vite plugin that adds a file to the Admin's page, which runs before the Admin starts. The
 * file plays a host's own Admin code, so it stays out of the plugin's `src/admin`.
 *
 * @param extensionsFile - The file's absolute path.
 * @returns The plugin.
 */
export const buildExtensionsPlugin = (extensionsFile: string) => ({
  name: "mostra-tests:extensions",
  transformIndexHtml: (_html: string, { server }: PageContext) => [
    {
      tag: "script",
      attrs: {
        type: "module",
        src: `${server?.config.base ?? "/"}@fs${extensionsFile}`,
      },
      injectTo: "body-prepend" as const,
    },
  ],
})
