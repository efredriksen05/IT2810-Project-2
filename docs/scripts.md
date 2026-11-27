# Scripts

The backend has four scripts. One imports the artworks to our main database `artex`, one adds derived search and filter fields to existing artworks, one measures how the database indexes perform, and one seeds the test database `artex_e2e_test`. All of them are run from the `backend` directory.

### Import paintings

The script imports artworks by searching The Met API for paintings with images. It only stores objects whose `objectName` is `Painting` or `Paintings`, whose `isPublicDomain` is true, and whose `primaryImageSmall` is non-empty. Dates are normalized before storage. The script can be found [here](/backend/src/scripts/importMetArtworks.ts). To run the script type the following command in a terminal in the backend directory:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run import:artworks
```

Current settings are constants in `src/scripts/importMetArtworks.ts`:

- `IMPORT_LIMIT = 1000` counts accepted artworks processed per run
- `INITIAL_OFFSET = 0` is used only when no checkpoint exists. Included for cases where manual control is needed
- Pages contain up to 100 IDs. Requests are sequential, with a 500 ms pause before object requests and a 2-second pause between pages.
- Progress is saved after each processed object in `artex.import_progress`, under `_id: "met-artworks"`.
- Existing artwork IDs are updated through upsert. HTTP 404 objects are skipped; other unsuccessful responses stop the run. Completed writes and saved progress remain available for the next run.

The script writes directly to `artex`

### Sync derived fields

Every artwork stores derived fields that search, filtering and sorting use, such as the words to search in, the grouped origins and a sortable title. The server adds them to artworks that are missing them on startup, so this script is only needed to update a database without starting the server. The script can be found [here](/backend/src/scripts/syncNormalizedFields.ts). Without `--write` it only reports how many artworks need updating:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run sync:normalized
MONGODB_URI="mongodb://127.0.0.1:27018" npm run sync:normalized -- --write
```

### Benchmark the queries

The script measures how long catalogue requests take with and without the indexes on a larger copy of the collection. The results and how to read them are described in [Benchmarks](/docs/benchmarks.md), and the script can be found [here](/backend/src/scripts/benchmarkQueries.ts).

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run benchmark:queries -- --setup --drop
```

`--setup` copies the artworks into the separate `artex_benchmark` database, and `--drop` deletes it afterwards. The script refuses to run against a database whose name does not contain `benchmark`, so it cannot replace real data.

### Seed the E2E database

The script populates the E2E test database with a representative subset of artwork data and predefined test fixtures. This provides a consistent and isolated dataset for end-to-end testing without modifying the original application data. Run the following command from the backend directory to seed the test database:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" MONGODB_DB=artex_e2e_test npm run seed:e2e
```

The script can be found [here](/backend/src/scripts/seedE2eDatabase.ts), it retrieves up to 50 artworks from `E2E_SOURCE_DB`, sorted by `id`, and verifies that the source database contains data. The target database's `users`, `galleries` and `met_artworks` collections are then cleared before inserting the selected artworks and deterministic fixtures for mobile pagination testing.
