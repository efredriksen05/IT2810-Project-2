import { afterEach, describe, expect, it, vi } from "vitest";
import { ObjectId, type Db } from "mongodb";
import {
  makeArtworkFilter,
  makePeriodFilter,
} from "../src/features/artworks/filters.js";
import { getArtworks } from "../src/features/artworks/queries.js";
import { getArtworkFilterOptions } from "../src/features/artworks/filterOptions.js";
import { requireUserId } from "../src/validation/identity.js";
import { validateProfileImage } from "../src/validation/profileImage.js";
import { createContext } from "../src/graphql/context.js";
import { toUser } from "../src/features/users/mapping.js";
import { createToken } from "../src/utils/token.js";

afterEach(() => vi.unstubAllEnvs());

describe("shared validation and mappings", () => {
  it("preserves authentication errors and returns a validated ObjectId", () => {
    expect(() => requireUserId({ userId: null })).toThrow(
      "You must be logged in",
    );
    expect(() => requireUserId({ userId: "invalid" })).toThrow(
      "You must be logged in",
    );
    expect(() =>
      requireUserId(
        { userId: "invalid" },
        { invalidMessage: "Invalid user ID" },
      ),
    ).toThrow("Invalid user ID");
    const id = new ObjectId();
    expect(requireUserId({ userId: id.toString() })).toEqual(id);
  });

  it("allows deleting images and validates all supported upload formats", () => {
    expect(() => validateProfileImage(null)).not.toThrow();
    for (const type of ["jpeg", "png", "webp"]) {
      expect(() =>
        validateProfileImage(`data:image/${type};base64,YQ==`),
      ).not.toThrow();
    }
    expect(() => validateProfileImage("https://example.com/image.png")).toThrow(
      "Invalid image format",
    );
    expect(() =>
      validateProfileImage(`data:image/png;base64,${"A".repeat(7_000_000)}`),
    ).toThrow("Image is too large");
  });

  it("maps public user fields without exposing the password hash", () => {
    const id = new ObjectId();
    expect(
      toUser({ _id: id, username: "alice", passwordHash: "private" }),
    ).toEqual({
      id: id.toString(),
      username: "alice",
      profileImage: null,
      coverImage: null,
    });
  });

  it("keeps missing or invalid tokens anonymous and recognizes existing users", async () => {
    vi.stubEnv("JWT_SECRET", "refactor-unit-test-secret");
    const id = new ObjectId();
    const findOne = vi.fn().mockResolvedValue({ _id: id });
    const db = { collection: () => ({ findOne }) } as unknown as Db;
    expect(await createContext(db)).toEqual({ userId: null });
    expect(await createContext(db, "Bearer invalid")).toEqual({ userId: null });
    expect(findOne).not.toHaveBeenCalled();
    expect(
      await createContext(db, `Bearer ${createToken(id.toString())}`),
    ).toEqual({ userId: id.toString() });
    expect(findOne).toHaveBeenCalledWith(
      { _id: id },
      { projection: { _id: 1 } },
    );
  });

  it("does not authenticate deleted accounts or tokens with invalid user IDs", async () => {
    vi.stubEnv("JWT_SECRET", "refactor-unit-test-secret");
    const findOne = vi.fn().mockResolvedValue(null);
    const db = { collection: () => ({ findOne }) } as unknown as Db;
    expect(
      await createContext(db, `Bearer ${createToken("invalid-id")}`),
    ).toEqual({ userId: null });
    expect(findOne).not.toHaveBeenCalled();
    expect(
      await createContext(
        db,
        `Bearer ${createToken(new ObjectId().toString())}`,
      ),
    ).toEqual({ userId: null });
  });
});

describe("artwork query contracts", () => {
  it("uses the same conditions for result rows and total counts, with ID as the tie breaker", async () => {
    const aggregate = vi.fn(() => ({ toArray: async () => [] }));
    const countDocuments = vi.fn().mockResolvedValue(0);
    const db = {
      collection: () => ({ aggregate, countDocuments }),
    } as unknown as Db;
    const args = {
      limit: 12,
      offset: 24,
      countries: ["France"],
      dateFrom: 1800,
      sort: "TITLE_ASC" as const,
    };
    await getArtworks(db, args);
    const pipeline = aggregate.mock.calls[0] as unknown as [
      Record<string, unknown>[],
    ];
    const stages = pipeline[0];
    expect(stages[0]).toEqual({ $match: countDocuments.mock.calls[0][0] });
    expect(stages).toContainEqual({
      $sort: { "normalized.titleSort": 1, id: 1 },
    });
    expect(stages).toContainEqual({ $skip: 24 });
    expect(stages).toContainEqual({ $limit: 12 });
  });

  it("omits only the selected facet's own condition", () => {
    const filters = {
      artists: ["Alice"],
      countries: ["France"],
      period: "YEARS_1800_1899" as const,
    };
    // Selected values are compared in lowercase, so look for that form.
    const countryFacet = JSON.stringify(
      makeArtworkFilter(filters, "countries"),
    );
    expect(countryFacet).not.toContain('"france"');
    expect(countryFacet).toContain("Alice");
    expect(countryFacet).toContain("1899");
    const timeFacet = JSON.stringify(makeArtworkFilter(filters, "time"));
    expect(timeFacet).toContain('"france"');
    expect(timeFacet).not.toContain("1899");
  });

  it("preserves exact legacy artist filtering and plural-country precedence", () => {
    const filter = JSON.stringify(
      makeArtworkFilter({
        artist: " Alice ",
        country: "UK",
        countries: ["France"],
      }),
    );
    expect(filter).toContain('"artist_display":" Alice "');
    // Selected values are compared in lowercase, so look for that form.
    expect(filter).toContain('"france"');
    expect(filter).not.toContain('"uk"');
  });

  it("shares period boundaries between the time options and artwork list", async () => {
    const countDocuments = vi.fn().mockResolvedValue(0);
    const db = {
      collection: () => ({
        aggregate: () => ({ toArray: async () => [] }),
        countDocuments,
      }),
    } as unknown as Db;
    await getArtworkFilterOptions(db, { period: "YEARS_1800_1899" });
    expect(countDocuments).toHaveBeenCalledWith(
      { $and: [{}, makePeriodFilter("YEARS_1800_1899")] },
      { collation: { locale: "en", strength: 1 } },
    );
  });
});
