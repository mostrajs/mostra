---
{"title": "A test database container of another Compose project blocks test:db:up", "modules": [], "areas": ["tooling", "testing"], "topics": ["tooling", "testing", "database"]}
---

# A test database container of another Compose project blocks test:db:up

`docker-compose.test.yml` gives the test database a fixed `container_name`,
`medusa-plugin-cms-test-db`. Docker Compose names the rest of a project after the folder of the
compose file, so the volume and the network belong to that folder, but the container name does not.

A container made from an earlier folder of the repository kept the name. Once it stopped, after a
restart of Docker, `yarn test:integration:http` failed before any test ran. Every test answered a bare
`AggregateError`, and the log only said `Error creating database::` and
`Error initializing database: AggregateError`: Postgres refused the connection, as nothing listened on
port 5432.

`yarn test:db:up` then created the volume and the network of the current project, but not the
container:

```
Error response from daemon: Conflict. The container name "/medusa-plugin-cms-test-db" is already in use
```

`yarn test:db:down` cannot remove that container either, as it belongs to another project.

When an integration test fails with `AggregateError` while it creates the database, check that the
test database runs with `docker ps -a --filter name=medusa-plugin-cms-test-db`. When the container
exists but `yarn test:db:up` reports the conflict, remove it with
`docker rm medusa-plugin-cms-test-db` and run `yarn test:db:up` again.
