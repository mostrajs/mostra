module.exports = {
  transform: {
    "^.+\\.[jt]s$": [
      "@swc/jest",
      { jsc: { parser: { syntax: "typescript" } } },
    ],
    // The editor's feature registry has its toolbar components, so its tests import them.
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
  // Lexical ships ES modules only, so its packages are compiled for the editor's tests too.
  transformIgnorePatterns: ["/node_modules/(?!(lexical|@lexical)/)"],
  // The Admin's Vite sets these constants. The editor's tests load the dashboard through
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
  testMatch: ["**/__tests__/**/*.unit.spec.ts"],
  moduleFileExtensions: ["js", "ts", "tsx", "json"],
  modulePathIgnorePatterns: ["<rootDir>/.medusa/"],
}
