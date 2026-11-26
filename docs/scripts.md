# Scripts

During development and testing we used two scripts, one to import the artworks to our main database `artex` and another to seed the test database `artex_e2e_test`.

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

### Seed the E2E database

The script populates the E2E test database with a representative subset of artwork data and predefined test fixtures. This provides a consistent and isolated dataset for end-to-end testing without modifying the original application data. Run the following command from the backend directory to seed the test database:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" MONGODB_DB=artex_e2e_test npm run seed:e2e
```

The script can be found [here](/backend/src/scripts/seedE2eDatabase.ts), it retrieves up to 50 artworks from `E2E_SOURCE_DB`, sorted by `id`, and verifies that the source database contains data. The target database's `users`, `galleries` and `met_artworks` collections are then cleared before inserting the selected artworks and deterministic fixtures for mobile pagination testing.
