# Artex backend

Artex uses Node.js, TypeScript, Apollo Server and MongoDB. The backend provides a GraphQL API for browsing artworks from The Metropolitan Museum of Art, authentication, profile images and personal galleries.

## Local setup

Select the shared Node version from the repository root with `nvm install` and `nvm use` (see `.nvmrc`). Then run backend commands from `backend`:

```bash
npm ci
```

Create a local `.env` file (do not commit it):

```dotenv
MONGODB_URI=mongodb://127.0.0.1:27018
MONGODB_DB=artex
JWT_SECRET=replace-with-your-own-secret
```

If using the group's database server, open the SSH tunnel in a separate terminal and keep it running:

```bash
ssh -N -L 27018:127.0.0.1:27017 <username>@it2810-12.idi.ntnu.no
```

Then start the backend:

```bash
npm run dev
```

The GraphQL endpoint is `http://127.0.0.1:3001/`. The frontend's Vite proxy forwards `/graphql` to this endpoint. Startup ensures indexes exist on `met_artworks.id`, `galleries.userId` and `users.username`; only the username index is unique.

| Variable           | Usage                                                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `MONGODB_URI`      | Server defaults to `mongodb://127.0.0.1:27017`; maintenance scripts require it.                                                                        |
| `MONGODB_DB`       | Server database name, default `artex`. Also selects the E2E seed target, default `artex_e2e_test`. Import and backfill currently use `artex` directly. |
| `JWT_SECRET`       | Required for issuing and verifying authentication tokens. Tokens expire after seven days.                                                              |
| `TEST_MONGODB_URI` | Isolated database tests, default `mongodb://127.0.0.1:27018`.                                                                                          |
| `E2E_SOURCE_DB`    | E2E seed source database, default `artex`.                                                                                                             |

Server startup and E2E seeding load `.env` through `dotenv`. Import, backfill and isolated database tests need their connection variables supplied by the shell.

## Commands and tests

The following commands and tests can be run from the backend folder:

```bash
npm run typecheck
npm run lint
npm run build
npm start
```

Run tests that do not need MongoDB or a running server:

```bash
npx vitest run tests/refactor.unit.test.ts tests/origins.unit.test.ts tests/normalizedFields.unit.test.ts tests/normalizeArtworkDates.test.ts tests/profile-images.test.ts
```

Run database integration tests with the tunnel active:

```bash
TEST_MONGODB_URI="mongodb://127.0.0.1:27018" npx vitest run tests/auth.test.ts tests/galleryCreation.test.ts tests/gallery-management.test.ts tests/gallery-removal.test.ts tests/gallery.test.ts tests/artwork-queries.integration.test.ts
```

These tests create their own temporary databases and remove them afterwards. They cover authentication, gallery ownership and management, artwork queries, and year bounds.

The remaining artwork API tests call a backend on `http://127.0.0.1:3001/` and expect artwork data, including specific artists and search matches. Start the backend with suitable data before running the full suite:

```bash
npm test
```

### End-to-end tests

Playwright is configured in the repository root. Install its dependencies and Chromium there:

```bash
npm ci
npx playwright install chromium
npm run test:e2e
```

Install frontend and backend dependencies beforehand. Keep the MongoDB tunnel on port `27018` active, provide `JWT_SECRET` in `backend/.env`, and stop any existing backend on port `3001`. Playwright seeds `artex_e2e_test`, starts a backend using that database, and starts or reuses the frontend on port `5173`.

## Maintenance scripts

Run these commands from `backend` in a regular terminal, not inside `mongosh`.

### Import paintings

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run import:artworks
```

The script searches The Met API for `painting` with images. It only stores objects whose `objectName` is `Painting` or `Paintings`, whose `isPublicDomain` is true, and whose `primaryImageSmall` is non-empty. Dates are normalized before storage.

Current settings are constants in `src/scripts/importMetArtworks.ts`:

- `IMPORT_LIMIT = 1000` counts accepted artworks processed per run, including updates to existing documents; it does not guarantee 1000 new documents.
- `INITIAL_OFFSET = 0` is used only when no checkpoint exists. Included for cases where manual control is needed
- Pages contain up to 100 IDs. Requests are sequential, with a 500 ms pause before object requests and a 2-second pause between pages.
- Progress is saved after each processed object in `artex.import_progress`, under `_id: "met-artworks"`.
- Existing artwork IDs are updated through upsert. HTTP 404 objects are skipped; other unsuccessful responses stop the run. Completed writes and saved progress remain available for the next run.

The script writes directly to `artex`. It does not currently read `IMPORT_LIMIT` or `START_OFFSET` from environment variables. Removing artworks does not reset its checkpoint.

### Backfill missing dates

Preview date updates without writing:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run backfill:dates
```

Apply them:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run backfill:dates -- --write
```

Backfill uses `artex`, fetches Met data for artworks missing `date_start` or `date_end`, and applies the shared date normalization. Existing fields with `null` values are not considered missing by this script.

### Sync derived search, filter and sort fields

The server adds the derived `normalized` fields to artworks that are missing them on startup. To check or apply this without starting the server:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run sync:normalized
MONGODB_URI="mongodb://127.0.0.1:27018" npm run sync:normalized -- --write
```

The script uses `MONGODB_DB` (default `artex`). Raising `NORMALIZED_FIELDS_VERSION` in `normalizedFields.ts` makes the next sync rebuild the fields on every artwork.

### Benchmark the queries

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run benchmark:queries -- --setup --drop
```

Copies `artex` `BENCHMARK_COPIES` times (default 30) into `artex_benchmark`, measures the catalogue requests without and with indexes, prints a table and drops the copy with `--drop`. The target database name must contain `benchmark`.

### Seed the E2E database

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" MONGODB_DB=artex_e2e_test npm run seed:e2e
```

Seeding reads up to 50 artworks from `E2E_SOURCE_DB`, sorted by `id`, and first checks that the source contains data. It then clears the target database's `users`, `galleries` and `met_artworks` collections and inserts the selected artworks and deterministic mobile pagination fixtures. Source and target database names must differ. Use a dedicated test database as the target.

## Project structure

```text
src/
  server.ts             # Database/index setup and Apollo Server startup
  db.ts                 # MongoDB connection and database selection
  createIndexes.ts      # Artwork ID, gallery owner and unique username indexes
  graphql/
    context.ts          # Shared request context and bearer-token verification
    typeDefs.ts         # GraphQL schema
    resolvers/          # Check login and input, then call the feature modules
  features/
    artworks/           # Filters, sorting, queries, filter options, derived fields, collation, date normalization and types
    galleries/          # Gallery queries and updates, and response mapping
    users/              # Accounts, profile images, the test user and response mapping
  types/                # MongoDB document types
  validation/           # Identity, credentials, pagination and profile image validation
  utils/                # Password hashing and JWT utilities
  scripts/              # Artwork import, date backfill and E2E seeding
```

Resolvers check who is logged in, validate the arguments and turn missing results into GraphQL errors. All database work happens in the feature modules. Artwork results and facet options share filter builders; each facet omits its own selection when calculating available options. Database document types are separate from the GraphQL schema.
