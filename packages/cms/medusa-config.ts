import path from "path"
import { defineConfig, Modules } from "@medusajs/framework/utils"
import { lexicalEditor } from "@mostrajs/rich-text-lexical"
import { CMS_MODULE } from "./src/modules/cms"
import { buildAdminConfig } from "./integration-tests/admin/app/build-admin-config"
import { UPLOADS_DIR } from "./integration-tests/admin/app/constants/app"
import { buildViteConfig } from "./integration-tests/admin/app/build-vite-config"
import { buildTestConfig } from "./integration-tests/modules/test-content/cms-config"

/**
 * The File Module of the browser tests, whose uploads go to the output of their run. The HTTP tests delete the
 * files they upload, so they keep Medusa's own.
 */
const ADMIN_TESTS_FILE_MODULE = {
  resolve: "@medusajs/medusa/file",
  options: {
    providers: [
      {
        resolve: "@medusajs/medusa/file-local",
        id: "local",
        options: { upload_dir: UPLOADS_DIR, private_upload_dir: UPLOADS_DIR },
      },
    ],
  },
}

/** The editor of the test app. The unit tests run on a small editor of their own. */
const EDITOR = lexicalEditor()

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
  plugins: [
    // Registers the editor in the Admin. Medusa loads its build, so a change to it needs a build first.
    "@mostrajs/rich-text-lexical",
    // A host's middleware on the store routes, which adds the relation paths the tests select.
    {
      resolve: path.join(__dirname, "integration-tests/plugins/test-host"),
      options: {},
    },
  ],
  modules: {
    ...(process.env.MOSTRA_ADMIN_TESTS && {
      [Modules.FILE]: ADMIN_TESTS_FILE_MODULE,
    }),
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
          ? buildAdminConfig(EDITOR)
          : buildTestConfig(EDITOR),
      },
    },
  },
})
