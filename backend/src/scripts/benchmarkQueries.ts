import "dotenv/config";
import { MongoClient, type Db } from "mongodb";
import type { ArtworkDocument } from "../types/documents.js";
import type { ArtworkQueryArgs } from "../features/artworks/types.js";
import { createIndexes } from "../createIndexes.js";
import { ARTWORK_COLLATION } from "../features/artworks/collation.js";
import { makeArtworkFilter } from "../features/artworks/filters.js";
import { getArtworkFilterOptions } from "../features/artworks/filterOptions.js";
import { syncNormalizedFields } from "../features/artworks/normalizedFields.js";
import { getArtworks } from "../features/artworks/queries.js";
import { getArtworkSort } from "../features/artworks/sorting.js";

// Gets the MongoDB connection details from environment variables
const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error("MONGODB_URI is missing");
}
const sourceName = process.env.BENCHMARK_SOURCE_DB ?? "artex";
const targetName = process.env.BENCHMARK_DB ?? "artex_benchmark";
const copies = Number(process.env.BENCHMARK_COPIES ?? 30);

// Prevents the benchmark from replacing a real database
if (targetName === sourceName || !targetName.includes("benchmark")) {
  throw new Error('The benchmark database name must contain "benchmark".');
}

// Representative catalogue requests, including combined filters, every kind of
// sort and a late page
const cases: { label: string; args: ArtworkQueryArgs }[] = [
  { label: "Search one word", args: { search: "night", limit: 12, offset: 0 } },
  {
    label: "Search two words",
    args: { search: "van gogh", limit: 12, offset: 0 },
  },
  {
    label: "Origin and time period",
    args: {
      origins: ["China"],
      period: "YEARS_1500_1799",
      limit: 12,
      offset: 0,
    },
  },
  {
    label: "Artists and year range",
    args: {
      artists: ["Edgar Degas", "Auguste Renoir"],
      dateFrom: 1870,
      dateTo: 1890,
      limit: 12,
      offset: 0,
    },
  },
  {
    label: "Title A-Z, first page",
    args: { sort: "TITLE_ASC", limit: 12, offset: 0 },
  },
  {
    label: "Artist Z-A, late page",
    args: { sort: "ARTIST_DESC", limit: 12, offset: 50_000 },
  },
  {
    label: "Art period, newest first",
    args: {
      artPeriods: ["Edo period (1615–1868)"],
      sort: "YEAR_DESC",
      limit: 12,
      offset: 0,
    },
  },
];

// Copies the source artworks several times with new IDs, so the queries run
// on a larger collection than the real one
async function createDataset(source: Db, target: Db) {
  await target.dropDatabase();
  const artworks = await source
    .collection<ArtworkDocument>("met_artworks")
    .find({}, { projection: { _id: 0, normalized: 0 } })
    .toArray();

  for (let copy = 0; copy < copies; copy++) {
    await target.collection<ArtworkDocument>("met_artworks").insertMany(
      artworks.map((artwork) => ({
        ...artwork,
        id: artwork.id + copy * 10_000_000,
      })),
    );
  }
  await syncNormalizedFields(target);
}

// Returns the median of several timings in milliseconds
function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

// Times a request a few times and returns the median
async function timeRequest(run: () => Promise<unknown>) {
  await run();
  const timings: number[] = [];
  for (let attempt = 0; attempt < 5; attempt++) {
    const start = performance.now();
    await run();
    timings.push(performance.now() - start);
  }
  return Math.round(median(timings));
}

// Returns how many documents MongoDB read to find one page of results
async function documentsExamined(db: Db, args: ArtworkQueryArgs) {
  const explanation = await db
    .collection<ArtworkDocument>("met_artworks")
    .find(makeArtworkFilter(args))
    .sort(getArtworkSort(args.sort))
    .skip(args.offset)
    .limit(args.limit)
    .collation(ARTWORK_COLLATION)
    .explain("executionStats");
  return explanation.executionStats.totalDocsExamined as number;
}

// Measures every case, including the filter options for the same filters
async function measure(db: Db) {
  const rows = [];
  for (const { label, args } of cases) {
    rows.push({
      label,
      examined: await documentsExamined(db, args),
      artworksMs: await timeRequest(() => getArtworks(db, args)),
      filterOptionsMs: await timeRequest(() =>
        getArtworkFilterOptions(db, args),
      ),
    });
  }
  return rows;
}

// Creates the dataset, measures without and with indexes and prints a table
async function run() {
  const client = new MongoClient(mongoUri!);
  try {
    await client.connect();
    const target = client.db(targetName);
    const artworks = target.collection("met_artworks");

    if (
      process.argv.includes("--setup") ||
      (await artworks.estimatedDocumentCount()) === 0
    ) {
      console.log(
        `Copying "${sourceName}" ${copies} times into "${targetName}"...`,
      );
      await createDataset(client.db(sourceName), target);
    }
    console.log(`Artworks: ${await artworks.countDocuments()}`);

    await artworks.dropIndexes();
    const before = await measure(target);
    await createIndexes(target);
    const after = await measure(target);

    console.table(
      before.map((row, index) => ({
        Request: row.label,
        "Docs read (no index)": row.examined,
        "Docs read (index)": after[index]!.examined,
        "Artworks ms (no index)": row.artworksMs,
        "Artworks ms (index)": after[index]!.artworksMs,
        "Filter options ms (no index)": row.filterOptionsMs,
        "Filter options ms (index)": after[index]!.filterOptionsMs,
      })),
    );

    if (process.argv.includes("--drop")) {
      await target.dropDatabase();
      console.log(`Dropped "${targetName}".`);
    }
  } finally {
    await client.close();
  }
}

// Runs the benchmark and reports any errors
run().catch((error: unknown) => {
  console.error("Benchmark failed:", error);
  process.exitCode = 1;
});
