import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ApolloProvider } from "@apollo/client/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "../lib/apolloClient";
import { useAuthStore } from "../store/authStore";
import { useProfileImages } from "../hooks/profile/useProfileImages";
import { useUploadProfileImage } from "../hooks/profile/useUploadProfileImage";
import ProfileHeader from "../components/profile/ProfileHeader";

const logout = vi.fn();

async function editProfile() {
  await userEvent.click(
    screen.getByRole("button", { name: "Profile options" }),
  );
  await userEvent.click(screen.getByRole("button", { name: "Edit profile" }));
}

function Profile() {
  const images = useProfileImages("token");
  const { removeImage, isUploading, removalError } =
    useUploadProfileImage("token");
  return (
    <>
      <ProfileHeader
        onLogout={logout}
        imageError={removalError}
        username="Alice"
        coverColor="#F3CA34"
        {...images}
        isUpdatingImages={isUploading}
        onCoverImageChange={() => {}}
        onProfileImageChange={() => {}}
        onRemoveCoverImage={() => void removeImage("cover")}
        onRemoveProfileImage={() => void removeImage("profile")}
      />
    </>
  );
}
const renderProfile = () =>
  render(
    <ApolloProvider client={apolloClient}>
      <Profile />
    </ApolloProvider>,
  );

describe("Profile image removal", () => {
  let saved: { profileImage: string | null; coverImage: string | null };
  let fail: boolean;
  beforeEach(async () => {
    await apolloClient.clearStore();
    useAuthStore
      .getState()
      .setAuth({ id: "alice", username: "Alice" }, "token");
    saved = { profileImage: "profile.png", coverImage: "cover.png" };
    fail = false;
    logout.mockReset();
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (_uri, options) => {
        const { operationName, variables } = JSON.parse(String(options?.body));
        let body;
        if (operationName === "GetProfileImages")
          body = { data: { me: { ...saved } } };
        else if (fail) body = { errors: [{ message: "Removal failed" }] };
        else {
          expect(variables.image).toBeNull();
          if (operationName === "UpdateProfileImage") {
            saved.profileImage = null;
            body = { data: { updateProfileImage: { profileImage: null } } };
          } else if (operationName === "UpdateCoverImage") {
            saved.coverImage = null;
            body = { data: { updateCoverImage: { coverImage: null } } };
          } else throw new Error(`Unexpected operation ${operationName}`);
        }
        return new Response(JSON.stringify(body), {
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
  });
  afterEach(async () => {
    cleanup();
    await apolloClient.clearStore();
    useAuthStore.getState().logout();
    sessionStorage.clear();
    vi.unstubAllGlobals();
  });

  it("keeps profile actions hidden until opened and logs out from the options", async () => {
    renderProfile();
    expect(
      screen.queryByRole("button", { name: "Log out" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove profile image" }),
    ).not.toBeInTheDocument();
    await userEvent.click(
      screen.getByRole("button", { name: "Profile options" }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Log out" }));
    expect(logout).toHaveBeenCalledOnce();
  });

  it("closes the options with Escape and returns from editing", async () => {
    renderProfile();
    await userEvent.click(
      screen.getByRole("button", { name: "Profile options" }),
    );
    await userEvent.keyboard("{Escape}");
    expect(
      screen.queryByRole("button", { name: "Edit profile" }),
    ).not.toBeInTheDocument();
    await editProfile();
    expect(
      screen.getByRole("dialog", { name: "Edit profile" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Remove cover image" }),
    ).not.toBeInTheDocument();
  });

  it.each(["profile", "cover"] as const)(
    "removes the %s image and restores the default after reloading",
    async (type) => {
      const user = userEvent.setup();
      renderProfile();
      await editProfile();
      await user.click(
        await screen.findByRole("button", { name: `Remove ${type} image` }),
      );
      await waitFor(() =>
        expect(
          screen.queryByRole("button", { name: `Remove ${type} image` }),
        ).not.toBeInTheDocument(),
      );
      expect(
        screen.getByRole("button", {
          name: `Remove ${type === "profile" ? "cover" : "profile"} image`,
        }),
      ).toBeInTheDocument();
      cleanup();
      await apolloClient.clearStore();
      renderProfile();
      await editProfile();
      await screen.findByRole("button", {
        name: `Remove ${type === "profile" ? "cover" : "profile"} image`,
      });
      expect(
        screen.queryByRole("button", { name: `Remove ${type} image` }),
      ).not.toBeInTheDocument();
      if (type === "profile")
        expect(
          screen.getByRole("button", { name: "Change profile image" }),
        ).toHaveTextContent("Change profile image");
      else expect(screen.queryByAltText("Cover")).not.toBeInTheDocument();
    },
  );

  it("shows an error and retains the image when removal fails", async () => {
    fail = true;
    renderProfile();
    await editProfile();
    await userEvent.click(
      await screen.findByRole("button", { name: "Remove profile image" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not remove profile image",
    );
    expect(
      screen.getByRole("button", { name: "Remove profile image" }),
    ).toBeEnabled();
  });
});
