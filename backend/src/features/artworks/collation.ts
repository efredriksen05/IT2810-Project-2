// Compares text without letter case and accents. Queries and the indexes
// they use must share this collation, or MongoDB cannot use the indexes.
export const ARTWORK_COLLATION = { locale: "en", strength: 1 } as const;
