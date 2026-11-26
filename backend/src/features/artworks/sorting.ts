import type { ArtworkSort } from "./types.js";

// Returns the MongoDB sort order based on the selected option
export function getArtworkSort(sort?: ArtworkSort) {
  let sortOrder: Record<string, 1 | -1>;

  switch (sort) {
    // Sorts artworks by title, A to Z
    case "TITLE_ASC":
      sortOrder = { "normalized.titleSort": 1, id: 1 };
      break;

    // Sorts artworks by title, Z to A
    case "TITLE_DESC":
      sortOrder = { "normalized.titleSort": -1, id: 1 };
      break;

    // Sorts artists A to Z, keeping unknown artists last
    case "ARTIST_ASC":
      sortOrder = {
        "normalized.artistUnknown": 1,
        "normalized.artistSort": 1,
        id: 1,
      };
      break;

    // Sorts artists Z to A, keeping unknown artists last
    case "ARTIST_DESC":
      sortOrder = {
        "normalized.artistUnknown": 1,
        "normalized.artistSort": -1,
        id: 1,
      };
      break;

    // Sorts artworks by year, oldest first and unknown dates last
    case "YEAR_ASC":
      sortOrder = { "normalized.dateUnknown": 1, date_start: 1, id: 1 };
      break;

    // Sorts artworks by year, newest first and unknown dates last
    case "YEAR_DESC":
      sortOrder = { "normalized.dateUnknown": 1, date_start: -1, id: 1 };
      break;

    // Uses ID as the default sort order
    default:
      sortOrder = { id: 1 };
  }

  return sortOrder;
}
