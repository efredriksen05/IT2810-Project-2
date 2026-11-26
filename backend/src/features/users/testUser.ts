import { readFile } from "node:fs/promises";
import type { Db, WithId } from "mongodb";
import type {
  ArtworkDocument,
  GalleryDocument,
  UserDocument,
} from "../../types/documents.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";

// Public on purpose: shared by reviewers and documented in the README.
// Usernames are stored in lowercase; displayUsername keeps the casing.
export const TEST_USER = {
  username: "vangoggi",
  displayUsername: "VanGoggi",
  password: "Artex2026",
} as const;

export const SAMPLE_GALLERIES = [
  {
    title: "Inspiration",
    artworkIds: [10067, 10159, 10190, 10464, 10463, 10468],
  },
  {
    title: "My masterpieces",
    artworkIds: [
      436524, 436525, 436526, 436527, 436528, 436529, 436530, 436531, 436532,
      436533, 436534, 436535, 436536, 437980, 437984, 437998, 438722, 459123,
    ],
  },
];

// Resolves to backend/assets from both src/ and the compiled dist/.
const IMAGES = new URL("../../../assets/test-user/", import.meta.url);

async function imageDataUrl(file: string) {
  const data = await readFile(new URL(file, IMAGES));
  return `data:image/webp;base64,${data.toString("base64")}`;
}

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
          displayUsername: TEST_USER.displayUsername,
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

  // Images are only added when missing, so existing ones are kept.
  const images = {
    ...(!user.profileImage && {
      profileImage: await imageDataUrl("profile.webp"),
    }),
    ...(!user.coverImage && { coverImage: await imageDataUrl("cover.webp") }),
  };
  if (Object.keys(images).length > 0) {
    await users.updateOne({ _id: user._id }, { $set: images });
  }

  for (const sample of SAMPLE_GALLERIES) {
    await ensureSampleGallery(db, user, sample);
  }
}

// Fills a gallery again if reviewers emptied it.
async function ensureSampleGallery(
  db: Db,
  user: WithId<UserDocument>,
  sample: (typeof SAMPLE_GALLERIES)[number],
) {
  const galleries = db.collection<GalleryDocument>("galleries");
  const userId = user._id;
  const gallery = await galleries.findOne({ userId, title: sample.title });
  if (gallery && gallery.artworkIds.length > 0) return;

  const artworkIds = await availableArtworkIds(db, sample.artworkIds);
  if (gallery) {
    await galleries.updateOne({ _id: gallery._id }, { $set: { artworkIds } });
  } else {
    await galleries.insertOne({
      userId,
      title: sample.title,
      artworkIds,
      createdAt: new Date(),
    });
  }
}

// Skips artworks missing from smaller databases, such as the E2E data.
async function availableArtworkIds(db: Db, artworkIds: number[]) {
  const found = await db
    .collection<ArtworkDocument>("met_artworks")
    .find({ id: { $in: artworkIds } }, { projection: { _id: 0, id: 1 } })
    .toArray();
  const foundIds = new Set(found.map(({ id }) => id));
  return artworkIds.filter((id) => foundIds.has(id));
}
