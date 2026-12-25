module.exports = {
  transform: {
    "^.+\\.[jt]s$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", decorators: true },
        },
      },
    ],
    // The rich text editor's feature registry holds its toolbar components, so its tests import them.
    "^.+\\.tsx$": [
      "@swc/jest",
      {
        jsc: {
          parser: { syntax: "typescript", tsx: true },
          transform: { react: { runtime: "automatic" } },
        },
      },
    ],
  },
  // Lexical ships ES modules only, so its packages are compiled for the rich text editor's tests too.
  transformIgnorePatterns: ["/node_modules/(?!(lexical|@lexical)/)"],
  // The Admin's Vite sets these constants. The rich text editor's tests load the dashboard through
  // @mostrajs/admin-ui, and the dashboard reads them as it loads.
  globals: {
    __AUTH_TYPE__: "session",
    __BACKEND_URL__: "/",
    __BASE__: "/app",
    __JWT_TOKEN_STORAGE_KEY__: "",
    __MAX_UPLOAD_FILE_SIZE__: 1024 * 1024,
    __STOREFRONT_URL__: "",
  },
  testEnvironment: "node",
  moduleFileExtensions: ["js", "ts", "tsx", "json"],
  modulePathIgnorePatterns: ["dist/", "<rootDir>/.medusa/"],
}

if (process.env.TEST_TYPE === "integration:http") {
  module.exports.testMatch = ["**/integration-tests/http/**/*.spec.[jt]s"]
  module.exports.setupFiles = ["./integration-tests/setup.js"]
} else if (process.env.TEST_TYPE === "integration:modules") {
  module.exports.testMatch = [
    "**/src/modules/*/__tests__/**/*.integration.spec.[jt]s",
  ]
  module.exports.setupFiles = ["./integration-tests/setup.js"]
} else {
  module.exports.testMatch = ["**/__tests__/**/*.unit.spec.[jt]s"]
}
