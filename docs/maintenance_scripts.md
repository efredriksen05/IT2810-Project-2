# Maintenance scripts

This document provides an overview of the maintenance scripts available in Artex, including their purpose, configuration and execution instructions. These scripts are intended for database maintenance, artwork data management and test data preparation, and are not required for regular use of the application.

### Import paintings

The script searches The Met API for paintings with images. It only stores objects whose `objectName` is `Painting` or `Paintings`, whose `isPublicDomain` is true, and whose `primaryImageSmall` is non-empty. Dates are normalized before storage. The script can be found [here](/backend/src/scripts/importMetArtworks.ts). To run the script type the following command in a terminal in the backend directory:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run import:artworks
```

Current settings are constants in `src/scripts/importMetArtworks.ts`:

- `IMPORT_LIMIT = 1000` counts accepted artworks processed per run, including updates to existing documents; it does not guarantee 1000 new documents.
- `INITIAL_OFFSET = 0` is used only when no checkpoint exists. Included for cases where manual control is needed
- Pages contain up to 100 IDs. Requests are sequential, with a 500 ms pause before object requests and a 2-second pause between pages.
- Progress is saved after each processed object in `artex.import_progress`, under `_id: "met-artworks"`.
- Existing artwork IDs are updated through upsert. HTTP 404 objects are skipped; other unsuccessful responses stop the run. Completed writes and saved progress remain available for the next run.

The script writes directly to `artex`

### Backfill missing dates

The script retrieves missing artwork dates from The Met API and applies the shared date normalization logic to ensure a consistent date format across the dataset. [Backfill script](/backend/src/scripts/backfillArtworkDates.ts)

Preview date updates without writing:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run backfill:dates
```

Apply them:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" npm run backfill:dates -- --write
```

Backfill uses `artex`, fetches Met data for artworks missing `date_start` or `date_end`, and applies the shared date normalization. Existing fields with `null` values are not considered missing by this script.

### Seed the E2E database

The script populates the E2E test database with a representative subset of artwork data and predefined test fixtures. This provides a consistent and isolated dataset for end-to-end testing without modifying the original application data. Run the following command from the backend directory to seed the test database:

```bash
MONGODB_URI="mongodb://127.0.0.1:27018" MONGODB_DB=artex_e2e_test npm run seed:e2e
```

The script retrieves up to 50 artworks from `E2E_SOURCE_DB`, sorted by `id`, and verifies that the source database contains data. The target database's `users`, `galleries` and `met_artworks` collections are then cleared before inserting the selected artworks and deterministic fixtures for mobile pagination testing.
