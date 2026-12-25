import path from "path"

/** The port of the app the tests start, apart from the ports a host uses. */
export const APP_PORT = 9200

/** Where the app answers, its Admin under `/app`. */
export const APP_URL = `http://localhost:${APP_PORT}`

/** The only user of the test database, created at each run. */
export const ADMIN_USER = {
  email: "admin@cms.test",
  password: "admin-of-the-test-app",
}

/** The folder of what a run writes, which git ignores. */
export const OUTPUT_DIR = path.join(__dirname, "../../.output")

/** The files a run uploads, which the start of the next run removes. */
export const UPLOADS_DIR = path.join(OUTPUT_DIR, "uploads")

/** The session of the signed-in user, which every test opens the Admin with. */
export const SESSION_FILE = path.join(OUTPUT_DIR, "session.json")
