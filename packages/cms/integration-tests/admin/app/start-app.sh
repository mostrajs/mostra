#!/usr/bin/env bash
set -euo pipefail

# Starts the plugin's test app with its Admin, on a new database with one Admin user. Playwright runs it
# and stops it, as playwright.config.ts says.
# Needs the test database: yarn test:db:up, at the repository's root.
# Usage: APP_PORT=<port> ADMIN_EMAIL=<email> ADMIN_PASSWORD=<password> bash start-app.sh

CONTAINER="medusa-plugin-cms-test-db"
DATABASE="mostra_cms_admin_test"

# Set here, so a local .env changes none of them.
export DATABASE_URL="postgres://postgres:postgres@localhost:5432/${DATABASE}"
export MEDUSA_BACKEND_URL="/"
# Tells medusa-config.ts to take the layouts of these tests.
export MOSTRA_ADMIN_TESTS="true"
# Medusa serves the Admin from its source in development only.
export NODE_ENV="development"

cd "$(dirname "${BASH_SOURCE[0]}")/../../.."

# Inside the container, so no other Postgres is touched. Medusa's own db:create writes to .env.
docker exec "$CONTAINER" dropdb --username postgres --if-exists --force "$DATABASE"
docker exec "$CONTAINER" createdb --username postgres "$DATABASE"

# The files the last run uploaded, which the new database does not know. The path is UPLOADS_DIR of
# app/constants/app.ts.
rm -rf integration-tests/admin/.output/uploads

medusa db:migrate --execute-all-links
medusa user --email "$ADMIN_EMAIL" --password "$ADMIN_PASSWORD"

# On this machine only, as the user's password is in the repository.
exec medusa start --host localhost --port "$APP_PORT"
