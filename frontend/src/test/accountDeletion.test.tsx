import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApolloProvider } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProfilePage from "../pages/ProfilePage";
import { apolloClient } from "../lib/apolloClient";
import { syncApolloAuth } from "../lib/syncApolloAuth";
import { useAuthStore } from "../store/authStore";

const PRIVATE_QUERY = gql`
  query PrivateGallery {
    gallery(id: "private", limit: 12, offset: 0) {
      id
      title
    }
  }
`;
const jsonResponse = (body: object) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json" },
  });

function renderProfile() {
  return render(
    <ApolloProvider client={apolloClient}>
      <MemoryRouter initialEntries={["/profile"]}>
        <Routes>
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/" element={<h1>Home page</h1>} />
        </Routes>
      </MemoryRouter>
    </ApolloProvider>,
  );
}

async function openConfirmation() {
  await userEvent.click(
    screen.getByRole("button", { name: "Profile options" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
  return screen.getByRole("dialog", { name: "Delete account?" });
}

describe("Account deletion from the profile menu", () => {
  let unsubscribe: () => void;
  let result: "success" | "error" | "false";
  let holdRequest: boolean;
  let resolveDeletion: (response: Response) => void;
  let operations: string[];

  beforeEach(async () => {
    await apolloClient.clearStore();
    useAuthStore
      .getState()
      .setAuth({ id: "alice", username: "Alice" }, "token");
    unsubscribe = syncApolloAuth();
    apolloClient.writeQuery({
      query: PRIVATE_QUERY,
      data: {
        gallery: {
          __typename: "GalleryPage",
          id: "private",
          title: "Private gallery",
        },
      },
    });
    result = "success";
    holdRequest = false;
    operations = [];
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (_uri, options) => {
        const { operationName } = JSON.parse(String(options?.body));
        operations.push(operationName);
        if (operationName === "GetProfileGalleries")
          return jsonResponse({
            data: { profileGalleries: { galleries: [], totalCount: 0 } },
          });
        if (operationName === "GetProfileImages")
          return jsonResponse({
            data: { me: { profileImage: null, coverImage: null } },
          });
        if (operationName !== "DeleteAccount")
          throw new Error(`Unexpected operation ${operationName}`);
        expect(new Headers(options?.headers).get("Authorization")).toBe(
          "Bearer token",
        );
        if (holdRequest)
          return new Promise<Response>((resolve) => {
            resolveDeletion = resolve;
          });
        if (result === "error")
          return jsonResponse({
            errors: [{ message: "Database unavailable" }],
          });
        return jsonResponse({ data: { deleteAccount: result !== "false" } });
      }),
    );
  });

  afterEach(async () => {
    cleanup();
    unsubscribe();
    useAuthStore.getState().logout();
    await apolloClient.clearStore();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("requires confirmation and allows cancellation without deleting the account", async () => {
    renderProfile();
    await screen.findByText("No galleries created");
    expect(
      screen.queryByRole("button", { name: "Delete account" }),
    ).not.toBeInTheDocument();
    const dialog = await openConfirmation();
    expect(dialog).toHaveTextContent(
      "account and all your galleries will be permanently deleted",
    );
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toHaveFocus();
    expect(operations).not.toContain("DeleteAccount");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Cancel" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Profile options" }),
    ).toHaveFocus();
    const reopened = await openConfirmation();
    fireEvent(reopened, new Event("cancel", { cancelable: true }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(operations).not.toContain("DeleteAccount");
    expect(useAuthStore.getState().token).toBe("token");
  });

  it("deletes only after confirmation, logs out, clears private cache and navigates home", async () => {
    renderProfile();
    await screen.findByText("No galleries created");
    const dialog = await openConfirmation();
    expect(apolloClient.readQuery({ query: PRIVATE_QUERY })).not.toBeNull();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete account" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Home page" }),
    ).toBeInTheDocument();
    expect(operations.filter((name) => name === "DeleteAccount")).toHaveLength(
      1,
    );
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().token).toBeNull();
    expect(JSON.parse(sessionStorage.getItem("auth")!).state.token).toBeNull();
    await waitFor(() =>
      expect(apolloClient.readQuery({ query: PRIVATE_QUERY })).toBeNull(),
    );
  });

  it.each(["error", "false"] as const)(
    "keeps the user logged in and shows an error on an unsuccessful response (%s)",
    async (failure) => {
      result = failure;
      renderProfile();
      await screen.findByText("No galleries created");
      const dialog = await openConfirmation();
      await userEvent.click(
        within(dialog).getByRole("button", { name: "Delete account" }),
      );
      expect(await within(dialog).findByRole("alert")).toHaveTextContent(
        "Could not delete account",
      );
      expect(useAuthStore.getState().token).toBe("token");
      expect(apolloClient.readQuery({ query: PRIVATE_QUERY })).not.toBeNull();
      expect(
        screen.queryByRole("heading", { name: "Home page" }),
      ).not.toBeInTheDocument();
      expect(
        within(dialog).getByRole("button", { name: "Delete account" }),
      ).toBeEnabled();
    },
  );

  it("prevents repeated confirmation or closing while the deletion is in progress", async () => {
    holdRequest = true;
    renderProfile();
    await screen.findByText("No galleries created");
    const dialog = await openConfirmation();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Delete account" }),
    );
    expect(
      within(dialog).getByRole("button", { name: "Deleting..." }),
    ).toBeDisabled();
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toBeDisabled();
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(dialog).toHaveAttribute("open");
    expect(operations.filter((name) => name === "DeleteAccount")).toHaveLength(
      1,
    );
    await act(async () => {
      resolveDeletion(jsonResponse({ data: { deleteAccount: true } }));
    });
    expect(
      await screen.findByRole("heading", { name: "Home page" }),
    ).toBeInTheDocument();
  });
});
