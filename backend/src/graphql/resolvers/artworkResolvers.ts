import type { Db } from "mongodb";

type ArtworkSort =
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "ARTIST_ASC"
  | "ARTIST_DESC"
  | "YEAR_ASC"
  | "YEAR_DESC"
  | null;

export function createArtworkResolvers(db: Db) {
  return {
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
        sort,
      }: {
        limit: number;
        offset: number;
        search?: string | null;
        artist?: string | null;
        sort?: ArtworkSort;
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

      const filter = {
        ...searchFilter,
        ...(artist ? { artist_display: artist } : {}),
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
