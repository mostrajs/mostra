import path from "path"
import { defineConfig, Modules } from "@medusajs/framework/utils"
import { CMS_MODULE } from "./src/modules/cms"
import { buildAdminConfig } from "./integration-tests/admin/app/build-admin-config"
import { buildViteConfig } from "./integration-tests/admin/app/build-vite-config"
import { buildRecipeTestConfig } from "./integration-tests/modules/test-content/recipe-cms-config"

/**
 * The app the integration tests run: the plugin's own `src` with the CMS module, a test module holding the
 * content models, a module of the project's own under the key `cms`, and a plugin that plays a host's
 * middleware. It is not part of the published package. The Caching Module is on, as in a host project,
 * so the tests see what the store's cached reads and their invalidation do.
 */
export default defineConfig({
  featureFlags: {
    caching: true,
  },
  // The HTTP tests turn the Admin off, so only its browser tests read this.
  admin: { vite: buildViteConfig },
  projectConfig: {
    http: {
      adminCors: "",
      authCors: "",
      storeCors: "",
      jwtSecret: "test",
      cookieSecret: "test",
    },
  },
  // A host's middleware on the store routes, which adds the relation paths the tests select.
  plugins: [
    {
      resolve: path.join(__dirname, "integration-tests/plugins/test-host"),
      options: {},
    },
  ],
  modules: {
    [Modules.CACHING]: {
      resolve: "@medusajs/medusa/caching",
      options: { in_memory: { enable: true } },
    },
    // Absolute: Medusa resolves a "./" path that does not start with "./src" inside "src".
    testContent: {
      resolve: path.join(__dirname, "integration-tests/modules/test-content"),
    },
    // A project's own module under the key `cms`, which runs beside the plugin's.
    cms: {
      resolve: path.join(__dirname, "integration-tests/modules/test-cms"),
    },
    [CMS_MODULE]: {
      resolve: "./src/modules/cms",
      options: {
        // The browser tests of the Admin lay out some of the test models' forms their own way.
        config: process.env.MOSTRA_ADMIN_TESTS
          ? buildAdminConfig()
          : buildRecipeTestConfig(),
      },
    },
  },
})
