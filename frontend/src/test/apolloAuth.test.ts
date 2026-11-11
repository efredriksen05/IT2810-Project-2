import { gql } from "@apollo/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "../lib/apolloClient";
import { syncApolloAuth } from "../lib/syncApolloAuth";
import { useAuthStore } from "../store/authStore";

const QUERY = gql`
  query SessionGalleries {
    myGalleries {
      id
      title
    }
  }
`;
const alice = { id: "alice", username: "Alice" };
const bob = { id: "bob", username: "Bob" };
const data = (title: string) => ({
  myGalleries: [{ __typename: "Gallery", id: "gallery", title }],
});
const response = (title: string) =>
  new Response(JSON.stringify({ data: data(title) }), {
    headers: { "Content-Type": "application/json" },
  });

describe("Apollo authentication and session cache", () => {
  let unsubscribe: () => void;
  let waitForSessionReset: () => Promise<void>;
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(async () => {
    useAuthStore.getState().logout();
    await apolloClient.clearStore();
    fetchMock.mockReset().mockResolvedValue(response("Current user"));
    vi.stubGlobal("fetch", fetchMock);
    const clearStore = vi.spyOn(apolloClient, "clearStore");
    let expectedClearStoreCalls = 0;
    // Wait for the actual asynchronous reset triggered by the subscription.
    waitForSessionReset = async () => {
      expectedClearStoreCalls += 1;
      expect(clearStore).toHaveBeenCalledTimes(expectedClearStoreCalls);
      await clearStore.mock.results.at(-1)?.value;
    };
    unsubscribe = syncApolloAuth();
  });

  afterEach(async () => {
    unsubscribe();
    useAuthStore.getState().logout();
    await apolloClient.clearStore();
    sessionStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends the current bearer token and preserves other request headers", async () => {
    useAuthStore.getState().setAuth(alice, "alice-token");
    await waitForSessionReset();
    await apolloClient.query({
      query: QUERY,
      context: { headers: { "X-Test": "preserved", Authorization: "stale" } },
    });
    const headers = new Headers(fetchMock.mock.calls[0][1]?.headers);
    expect(headers.get("Authorization")).toBe("Bearer alice-token");
    expect(headers.get("X-Test")).toBe("preserved");
  });

  it("removes even explicitly supplied authorization headers when logged out", async () => {
    await apolloClient.query({
      query: QUERY,
      context: { headers: { Authorization: "Bearer stale-token" } },
    });
    expect(
      new Headers(fetchMock.mock.calls[0][1]?.headers).has("Authorization"),
    ).toBe(false);
  });

  it.each(["logout", "user", "token"])(
    "clears cached data on %s changes and fetches fresh data",
    async (change) => {
      useAuthStore.getState().setAuth(alice, "alice-token");
      await waitForSessionReset();
      fetchMock.mockResolvedValueOnce(response("Alice private data"));
      await apolloClient.query({ query: QUERY });
      await apolloClient.query({ query: QUERY });
      expect(fetchMock).toHaveBeenCalledTimes(1);

      if (change === "logout") useAuthStore.getState().logout();
      if (change === "user")
        useAuthStore.getState().setAuth(bob, "alice-token");
      if (change === "token")
        useAuthStore.getState().setAuth(alice, "new-token");

      await waitForSessionReset();
      expect(apolloClient.readQuery({ query: QUERY })).toBeNull();
      const result = await apolloClient.query({ query: QUERY });
      expect(result.data).toEqual(data("Current user"));
      expect(fetchMock).toHaveBeenCalledTimes(2);
      const expectedToken =
        change === "logout"
          ? null
          : `Bearer ${change === "token" ? "new-token" : "alice-token"}`;
      expect(
        new Headers(fetchMock.mock.calls[1][1]?.headers).get("Authorization"),
      ).toBe(expectedToken);
    },
  );

  it("keeps cached queries when only user profile information changes", async () => {
    useAuthStore.getState().setAuth(alice, "alice-token");
    await waitForSessionReset();
    await apolloClient.query({ query: QUERY });
    useAuthStore
      .getState()
      .setAuth({ ...alice, username: "Updated name" }, "alice-token");
    await apolloClient.query({ query: QUERY });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(apolloClient.readQuery({ query: QUERY })).toEqual(
      data("Current user"),
    );
  });

  it.each(["logout", "switch"])(
    "rejects an old session response arriving after %s",
    async (change) => {
      useAuthStore.getState().setAuth(alice, "alice-token");
      await waitForSessionReset();
      let resolveRequest!: (response: Response) => void;
      fetchMock.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveRequest = resolve;
          }),
      );
      const pending = apolloClient.query({ query: QUERY });
      const rejected = expect(pending).rejects.toThrow();
      expect(fetchMock).toHaveBeenCalledTimes(1);
      if (change === "logout") useAuthStore.getState().logout();
      else useAuthStore.getState().setAuth(bob, "bob-token");
      resolveRequest(response("Alice private data"));
      await rejected;
      await waitForSessionReset();
      expect(apolloClient.readQuery({ query: QUERY })).toBeNull();
      expect((await apolloClient.query({ query: QUERY })).data).toEqual(
        data("Current user"),
      );
    },
  );
});
