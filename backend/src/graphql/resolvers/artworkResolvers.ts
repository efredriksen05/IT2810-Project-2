import type { Db } from "mongodb";

type ArtworkSort =
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "ARTIST_ASC"
  | "ARTIST_DESC"
  | "YEAR_ASC"
  | "YEAR_DESC"
  | null;

type ArtworkPeriod =
  | "BEFORE_1500"
  | "YEARS_1500_1799"
  | "CENTURY_19"
  | "CENTURY_20_PLUS"
  | null;

async function distinctArtworkValues(db: Db, field: "culture" | "period") {
  const values = await db.collection("met_artworks").aggregate<{ name: string }>([
    { $match: { [field]: { $type: "string" } } },
    { $project: { name: { $trim: { input: `$${field}` } } } },
    { $match: { name: { $regex: "\\S" } } },
    { $group: { _id: "$name" } },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, name: "$_id" } },
  ]).toArray();

  return values.map(({ name }) => name);
}

export function createArtworkResolvers(db: Db) {
  return {
    cultures: () => distinctArtworkValues(db, "culture"),
    artPeriods: () => distinctArtworkValues(db, "period"),

    countries: async () => {
      const countries = await db.collection("met_artworks").aggregate<{ name: string }>([
        { $match: { country: { $type: "string" } } },
        { $project: { name: { $trim: { input: "$country" } } } },
        { $match: { name: { $regex: "\\S" } } },
        { $group: { _id: "$name" } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, name: "$_id" } },
      ]).toArray();

      return countries.map(({ name }) => name);
    },

    artists: async (
      _: unknown,
      {
        limit,
        offset,
        search,
      }: {
        limit: number;
        offset: number;
        search?: string | null;
      },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }

      const collection = db.collection("met_artworks");
      const searchTerm = search?.trim() ?? "";

      const escapedSearchTerm = searchTerm.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      const artists = await collection
        .aggregate<{ name: string }>([
          {
            $match: {
              artist_display: { $type: "string" },
            },
          },
          {
            $match: {
              artist_display: {
                $regex: escapedSearchTerm,
                $options: "i",
              },
            },
          },
          {
            $group: {
              _id: "$artist_display",
            },
          },
          {
            $match: {
              _id: { $regex: "\\S" },
            },
          },
          { $sort: { _id: 1 } },
          { $skip: offset },
          { $limit: limit },
          {
            $project: {
              _id: 0,
              name: "$_id",
            },
          },
        ])
        .toArray();

      return artists.map((artist) => artist.name);
    },

    artwork: async (_: unknown, { id }: { id: number }) => {
      const collection = db.collection("met_artworks");

      return await collection.findOne({ id });
    },

    artworks: async (
      _: unknown,
      {
        limit,
        offset,
        search,
        artist,
        artists,
        country,
        countries,
        culture,
        cultures,
        artPeriod,
        artPeriods,
        sort,
        period,
        dateFrom,
        dateTo,
      }: {
        limit: number;
        offset: number;
        search?: string | null;
        artist?: string | null;
        artists?: string[] | null;
        country?: string | null;
        countries?: string[] | null;
        culture?: string | null;
        cultures?: string[] | null;
        artPeriod?: string | null;
        artPeriods?: string[] | null;
        sort?: ArtworkSort;
        period?: ArtworkPeriod;
        dateFrom?: number | null;
        dateTo?: number | null;
      },
    ) => {
      if (limit < 1 || limit > 100 || offset < 0) {
        throw new Error("Invalid pagination parameters");
      }

      const collection = db.collection("met_artworks");
      const searchTerm = search?.trim() ?? "";

      const escapedSearchTerm = searchTerm.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&",
      );

      const searchFilter = searchTerm
        ? {
            $or: [
              {
                title: {
                  $regex: escapedSearchTerm,
                  $options: "i",
                },
              },
              {
                artist_display: {
                  $regex: escapedSearchTerm,
                  $options: "i",
                },
              },
            ],
          }
        : {};

      const periodFilter = (() => {
        switch (period) {
          case "BEFORE_1500":
            return { date_start: { $lte: 1499 } };
          case "YEARS_1500_1799":
            return { $expr: { $and: [
              { $isNumber: "$date_start" },
              { $lte: ["$date_start", 1799] },
              { $gte: [{ $cond: [{ $isNumber: "$date_end" }, "$date_end", "$date_start"] }, 1500] },
            ] } };
          case "CENTURY_19":
            return { $expr: { $and: [
              { $isNumber: "$date_start" },
              { $lte: ["$date_start", 1899] },
              { $gte: [{ $cond: [{ $isNumber: "$date_end" }, "$date_end", "$date_start"] }, 1800] },
            ] } };
          case "CENTURY_20_PLUS":
            return { $expr: { $and: [
              { $isNumber: "$date_start" },
              { $gte: [{ $cond: [{ $isNumber: "$date_end" }, "$date_end", "$date_start"] }, 1900] },
            ] } };
          default:
            return {};
        }
      })();

      const dateRangeFilter = (() => {
        const conditions = [
          { $isNumber: "$date_start" },
          ...(typeof dateTo === "number" ? [{ $lte: ["$date_start", dateTo] }] : []),
          ...(typeof dateFrom === "number"
            ? [{
                $gte: [
                  {
                    $cond: [
                      { $isNumber: "$date_end" },
                      "$date_end",
                      "$date_start",
                    ],
                  },
                  dateFrom,
                ],
              }]
            : []),
        ];

        return conditions.length > 1 ? { $expr: { $and: conditions } } : {};
      })();

      const filter = {
        $and: [
          searchFilter,
          ...(artist ? [{ artist_display: artist }] : []),
          ...(artists?.length ? [{ artist_display: { $in: artists } }] : []),
          ...(country || countries?.length
            ? [{
                $expr: {
                  $in: [
                    { $trim: { input: { $ifNull: ["$country", ""] } } },
                    countries?.length ? countries : [country],
                  ],
                },
              }]
            : []),
          ...(culture || cultures?.length
            ? [{
                $expr: {
                  $in: [
                    { $trim: { input: { $ifNull: ["$culture", ""] } } },
                    cultures?.length ? cultures : [culture],
                  ],
                },
              }]
            : []),
          ...(artPeriod || artPeriods?.length
            ? [{
                $expr: {
                  $in: [
                    { $trim: { input: { $ifNull: ["$period", ""] } } },
                    artPeriods?.length ? artPeriods : [artPeriod],
                  ],
                },
              }]
            : []),
          periodFilter,
          dateRangeFilter,
        ],
      };

      let sortOrder: Record<string, 1 | -1>;

      switch (sort) {
        case "TITLE_ASC":
          sortOrder = { titleSort: 1, id: 1 };
          break;

        case "TITLE_DESC":
          sortOrder = { titleSort: -1, id: 1 };
          break;

        case "ARTIST_ASC":
          sortOrder = {
            artistUnknown: 1,
            artist_display: 1,
            id: 1,
          };
          break;

        case "ARTIST_DESC":
          sortOrder = {
            artistUnknown: 1,
            artist_display: -1,
            id: 1,
          };
          break;

        case "YEAR_ASC":
          sortOrder = { dateUnknown: 1, date_start: 1, id: 1 };
          break;

        case "YEAR_DESC":
          sortOrder = { dateUnknown: 1, date_start: -1, id: 1 };
          break;

        default:
          sortOrder = { id: 1 };
      }

      const [artworks, totalCount] = await Promise.all([
        collection
          .aggregate(
            [
              { $match: filter },
              {
                $set: {
                  dateUnknown: {
                    $cond: [{ $isNumber: "$date_start" }, 0, 1],
                  },
                  artistUnknown: {
                    $cond: [
                      {
                        $in: [
                          {
                            $toLower: {
                              $trim: {
                                input: {
                                  $ifNull: ["$artist_display", ""],
                                },
                              },
                            },
                          },
                          ["", "unknown"],
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                  titleSort: {
                    $reduce: {
                      input: ['"', "“", "”"],
                      initialValue: "$title",
                      in: {
                        $replaceAll: {
                          input: "$$value",
                          find: "$$this",
                          replacement: "",
                        },
                      },
                    },
                  },
                },
              },
              { $sort: sortOrder },
              { $skip: offset },
              { $limit: limit },
              { $unset: ["titleSort", "artistUnknown", "dateUnknown"] },
            ],
            {
              collation: {
                locale: "en",
                strength: 1,
              },
            },
          )
          .toArray(),

        collection.countDocuments(filter, {
          collation: {
            locale: "en",
            strength: 1,
          },
        }),
      ]);

      return {
        artworks,
        totalCount,
      };
    },
  };
}
