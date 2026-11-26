import type { Db, WithId } from "mongodb";
import type {
  ArtworkDocument,
  GalleryDocument,
  UserDocument,
} from "../../types/documents.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";

// Public on purpose: shared by reviewers and documented in the README.
export const TEST_USER = {
  username: "testuser",
  password: "Artex2026",
} as const;

export const SAMPLE_GALLERY = {
  title: "Examiner's picks",
  artworkIds: [48890, 12028, 435962, 544531, 63368, 437426, 436121, 40429],
};

export function isTestUser(user: Pick<UserDocument, "username">) {
  return user.username === TEST_USER.username;
}

// Runs on every startup and only adds what is missing.
export async function ensureTestUser(db: Db) {
  const users = db.collection<UserDocument>("users");
  const existing = await users.findOne({ username: TEST_USER.username });

  if (!existing) {
    await users.updateOne(
      { username: TEST_USER.username },
      {
        $setOnInsert: {
          username: TEST_USER.username,
          displayUsername: TEST_USER.username,
          passwordHash: await hashPassword(TEST_USER.password),
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
  } else if (
    typeof existing.passwordHash !== "string" ||
    !(await verifyPassword(TEST_USER.password, existing.passwordHash))
  ) {
    // The name may have been registered with another password.
    await users.updateOne(
      { _id: existing._id },
      { $set: { passwordHash: await hashPassword(TEST_USER.password) } },
    );
  }

  const user = await users.findOne({ username: TEST_USER.username });
  if (!user) throw new Error("Could not create the test user");

  await ensureSampleGallery(db, user);
}

// Fills the gallery again if reviewers emptied it.
async function ensureSampleGallery(db: Db, user: WithId<UserDocument>) {
  const galleries = db.collection<GalleryDocument>("galleries");
  const userId = user._id;
  const gallery = await galleries.findOne({
    userId,
    title: SAMPLE_GALLERY.title,
  });
  if (gallery && gallery.artworkIds.length > 0) return;

  const artworkIds = await availableSampleArtworkIds(db);
  if (gallery) {
    await galleries.updateOne({ _id: gallery._id }, { $set: { artworkIds } });
  } else {
    await galleries.insertOne({
      userId,
      title: SAMPLE_GALLERY.title,
      artworkIds,
      createdAt: new Date(),
    });
  }
}

// Skips artworks missing from smaller databases, such as the E2E data.
async function availableSampleArtworkIds(db: Db) {
  const found = await db
    .collection<ArtworkDocument>("met_artworks")
    .find(
      { id: { $in: SAMPLE_GALLERY.artworkIds } },
      { projection: { _id: 0, id: 1 } },
    )
    .toArray();
  const foundIds = new Set(found.map(({ id }) => id));
  return SAMPLE_GALLERY.artworkIds.filter((id) => foundIds.has(id));
}
