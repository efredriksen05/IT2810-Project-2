import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { ApolloProvider } from "@apollo/client/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apolloClient } from "../lib/apolloClient";
import { useAuthStore } from "../store/authStore";
import { useProfileImages } from "../hooks/profile/useProfileImages";
import { useProfileImageActions } from "../hooks/profile/useProfileImageActions";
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
  const { uploadImage, removeImage, isUpdating, removalError } =
    useProfileImageActions("token");
  return (
    <>
      <ProfileHeader
        onLogout={logout}
        onDeleteAccount={() => {}}
        imageError={removalError}
        username="Alice"
        coverColor="#F3CA34"
        {...images}
        isUpdatingImages={isUpdating}
        onCoverImageChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void uploadImage(file, "cover");
        }}
        onProfileImageChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void uploadImage(file, "profile");
        }}
        onRemoveCoverImage={() => void removeImage("cover")}
        onRemoveProfileImage={() => void removeImage("profile")}
      />
    </>
  );
}
const renderProfile = () =>
  render(
    <ApolloProvider client={apolloClient}>
      <MemoryRouter>
        <Profile />
      </MemoryRouter>
    </ApolloProvider>,
  );

// The edit dialog has a button with the same name. Browsers hide the page
// behind an open dialog, but jsdom does not, so this picks the one outside it.
function profilePictureButton() {
  const button = screen
    .getAllByRole("button", { name: "Change profile image" })
    .find((element) => !element.closest("dialog"));
  if (!button) throw new Error("Profile picture button not found");
  return button;
}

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
          expect(
            variables.image === null || typeof variables.image === "string",
          ).toBe(true);
          if (operationName === "UpdateProfileImage") {
            saved.profileImage = variables.image;
            body = {
              data: {
                updateProfileImage: { profileImage: saved.profileImage },
              },
            };
          } else if (operationName === "UpdateCoverImage") {
            saved.coverImage = variables.image;
            body = {
              data: { updateCoverImage: { coverImage: saved.coverImage } },
            };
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
    vi.restoreAllMocks();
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
        expect(profilePictureButton()).toHaveTextContent(
          "Change profile image",
        );
      else expect(screen.queryByAltText("Cover")).not.toBeInTheDocument();
    },
  );

  it.each(["profile", "cover"] as const)(
    "uploads a %s image and refreshes its displayed value",
    async (type) => {
      const user = userEvent.setup();
      renderProfile();
      await editProfile();
      await screen.findByRole("button", { name: `Remove ${type} image` });
      const input = screen.getByLabelText(
        type === "profile" ? "Profile image file" : "Cover image file",
      );
      await user.upload(
        input,
        new File(["new image"], "new.png", { type: "image/png" }),
      );
      const expectedImage = "data:image/png;base64,bmV3IGltYWdl";
      await waitFor(() =>
        expect(saved[type === "profile" ? "profileImage" : "coverImage"]).toBe(
          expectedImage,
        ),
      );
      const displayedImage = () =>
        type === "profile"
          ? profilePictureButton().querySelector("img")
          : screen.getByAltText("Cover");
      await waitFor(() =>
        expect(displayedImage()).toHaveAttribute("src", expectedImage),
      );
      expect(saved[type === "profile" ? "coverImage" : "profileImage"]).toBe(
        type === "profile" ? "cover.png" : "profile.png",
      );
      expect(input).toHaveValue("");
    },
  );

  it("clears a previous removal error when uploading a new image", async () => {
    const user = userEvent.setup();
    fail = true;
    renderProfile();
    await editProfile();
    await user.click(
      await screen.findByRole("button", { name: "Remove profile image" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not remove profile image",
    );

    fail = false;
    await user.upload(
      screen.getByLabelText("Profile image file"),
      new File(["new image"], "new.png", { type: "image/png" }),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await waitFor(() =>
      expect(profilePictureButton().querySelector("img")).toHaveAttribute(
        "src",
        "data:image/png;base64,bmV3IGltYWdl",
      ),
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("rejects invalid image files without updating saved images", async () => {
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    renderProfile();
    await editProfile();
    await screen.findByRole("button", { name: "Remove profile image" });
    const user = userEvent.setup({ applyAccept: false });
    await user.upload(
      screen.getByLabelText("Profile image file"),
      new File(["invalid"], "bad.txt", { type: "text/plain" }),
    );
    expect(alert).toHaveBeenCalledWith(
      "Please select a JPEG, PNG or WebP image",
    );
    expect(saved.profileImage).toBe("profile.png");
    expect(
      screen.getByRole("button", { name: "Remove profile image" }),
    ).toBeEnabled();
  });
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
