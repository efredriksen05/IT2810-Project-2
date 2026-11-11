import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, act, fireEvent, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import GalleryPage from "../pages/GalleryPage";
import { useGallery } from "../hooks/gallery/useGallery";
import { useRemoveArtworkFromGallery } from "../hooks/gallery/useRemoveArtworkFromGallery";
import { useRenameGalleryMutation } from "../hooks/gallery/useRenameGalleryMutation";
import { useDeleteGallery } from "../hooks/gallery/useDeleteGallery";
import userEvent from "@testing-library/user-event";

vi.mock("../hooks/gallery/useGallery", () => ({
  useGallery: vi.fn(),
}));

vi.mock("../hooks/gallery/useRemoveArtworkFromGallery", () => ({
  useRemoveArtworkFromGallery: vi.fn(),
}));

const mockedUseRemoveArtworkFromGallery = vi.mocked(
  useRemoveArtworkFromGallery,
);

const mockRemoveArtwork =
  vi.fn<ReturnType<typeof useRemoveArtworkFromGallery>["removeArtwork"]>();

const mockedUseGallery = vi.mocked(useGallery);

vi.mock("../hooks/gallery/useRenameGalleryMutation", () => ({
  useRenameGalleryMutation: vi.fn(),
}));

vi.mock("../hooks/gallery/useDeleteGallery", () => ({
  useDeleteGallery: vi.fn(),
}));

const mockedUseRenameGalleryMutation = vi.mocked(useRenameGalleryMutation);
const mockedUseDeleteGallery = vi.mocked(useDeleteGallery);

const mockRenameGallery =
  vi.fn<ReturnType<typeof useRenameGalleryMutation>["renameGallery"]>();

const mockDeleteGallery =
  vi.fn<ReturnType<typeof useDeleteGallery>["deleteGallery"]>();

function ProfileDestination() {
  const location = useLocation();

  return (
    <div>
      <h1>Profile page</h1>
      <p>{location.state?.successMessage}</p>
    </div>
  );
}

function renderGalleryPage() {
  return render(
    <MemoryRouter initialEntries={["/galleries/test-gallery"]}>
      <Routes>
        <Route path="/galleries/:id" element={<GalleryPage />} />
        <Route path="/profile" element={<ProfileDestination />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GalleryPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();

    mockedUseRenameGalleryMutation.mockReturnValue({
      renameGallery: mockRenameGallery,
      renaming: false,
      error: "",
    });

    mockedUseDeleteGallery.mockReturnValue({
      deleteGallery: mockDeleteGallery,
      deleting: false,
      error: "",
    });

    mockedUseRemoveArtworkFromGallery.mockReturnValue({
      removeArtwork: mockRemoveArtwork,
      removingId: null,
      error: "",
    });
  });

  it("shows a loading message while fetching the gallery", () => {
    mockedUseGallery.mockReturnValue({
      gallery: null,
      loading: true,
      error: "",
    });

    renderGalleryPage();

    expect(
      screen.getByRole("status", { name: "Gallery loading" }),
    ).toHaveTextContent("Loading gallery...");

    expect(
      screen.queryByRole("heading", { name: "Gallery not found" }),
    ).not.toBeInTheDocument();
  });

  it("shows not found when the gallery does not exist", () => {
    mockedUseGallery.mockReturnValue({
      gallery: null,
      loading: false,
      error: "",
    });

    renderGalleryPage();

    expect(
      screen.getByRole("heading", { name: "Gallery not found" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("status", { name: "Gallery loading" }),
    ).not.toBeInTheDocument();

    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error message when fetching the gallery fails", () => {
    mockedUseGallery.mockReturnValue({
      gallery: null,
      loading: false,
      error: "Network error",
    });

    renderGalleryPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load gallery: Network error",
    );

    expect(
      screen.queryByRole("heading", { name: "Gallery not found" }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("status", { name: "Gallery loading" }),
    ).not.toBeInTheDocument();
  });

  it("shows an empty message when the gallery has no artworks", () => {
    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    });

    renderGalleryPage();

    expect(
      screen.getByRole("heading", { name: "My gallery" }),
    ).toBeInTheDocument();

    expect(
      screen.getByText("This gallery has no artworks yet."),
    ).toBeInTheDocument();

    expect(screen.getByText("0 artworks")).toBeInTheDocument();
  });

  it("shows gallery content without pagination for one artwork", () => {
    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 1,
        artworks: [
          {
            id: 1,
            title: "Test artwork",
            artist_display: "Test artist",
          },
        ],
      },
      loading: false,
      error: "",
    });

    renderGalleryPage();

    expect(
      screen.getByRole("heading", { name: "My gallery" }),
    ).toBeInTheDocument();

    expect(screen.getByText("1 artwork")).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Test artwork" }),
    ).toBeInTheDocument();

    expect(screen.getByText("Test artist")).toBeInTheDocument();

    expect(
      screen.queryByRole("navigation", { name: "Artwork pagination" }),
    ).not.toBeInTheDocument();
  });

  it("navigates between gallery pages", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 13,
        artworks: [
          {
            id: 1,
            title: "Test artwork",
            artist_display: "Test artist",
          },
        ],
      },
      loading: false,
      error: "",
    });

    renderGalleryPage();

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 2, 12);
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Previous" }));

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 1, 12);
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });

  it("shows removal actions only in edit mode", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 1,
        artworks: [{ id: 1, title: "Test artwork" }],
      },
      loading: false,
      error: "",
    });

    renderGalleryPage();

    const removeName = "Remove Test artwork from this gallery";

    expect(
      screen.queryByRole("button", { name: removeName }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));

    expect(screen.getByRole("button", { name: removeName })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(
      screen.queryByRole("button", { name: removeName }),
    ).not.toBeInTheDocument();

    expect(mockRemoveArtwork).not.toHaveBeenCalled();
  });

  it("removes an artwork and displays updated gallery data", async () => {
    const user = userEvent.setup();
    let artworkRemoved = false;

    mockedUseGallery.mockImplementation(() => ({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: artworkRemoved ? 0 : 1,
        artworks: artworkRemoved ? [] : [{ id: 1, title: "Test artwork" }],
      },
      loading: false,
      error: "",
    }));

    mockRemoveArtwork.mockImplementation(async () => {
      artworkRemoved = true;

      return {
        id: "test-gallery",
        userId: "owner",
        title: "My gallery",
        artworkIds: [],
      };
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(
      screen.getByRole("button", {
        name: "Remove Test artwork from this gallery",
      }),
    );

    expect(mockRemoveArtwork).toHaveBeenCalledExactlyOnceWith(
      "test-gallery",
      1,
    );

    expect(
      await screen.findByText('"Test artwork" was removed from this gallery.'),
    ).toBeInTheDocument();

    // Simulate updated Apollo query data on the next render.
    await user.click(screen.getByRole("button", { name: "Done" }));

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 1, 12);

    expect(screen.getByText("0 artworks")).toBeInTheDocument();

    expect(
      screen.getByText("This gallery has no artworks yet."),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Test artwork" }),
    ).not.toBeInTheDocument();
  });

  it("keeps the artwork when removal fails", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 1,
        artworks: [{ id: 1, title: "Test artwork" }],
      },
      loading: false,
      error: "",
    });

    mockRemoveArtwork.mockResolvedValue(null);

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(
      screen.getByRole("button", {
        name: "Remove Test artwork from this gallery",
      }),
    );

    expect(mockRemoveArtwork).toHaveBeenCalledExactlyOnceWith(
      "test-gallery",
      1,
    );

    expect(
      screen.getByRole("heading", { name: "Test artwork" }),
    ).toBeInTheDocument();

    expect(screen.getByText("1 artwork")).toBeInTheDocument();

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 1, 12);

    expect(
      screen.queryByText('"Test artwork" was removed from this gallery.'),
    ).not.toBeInTheDocument();
  });

  it("shows removal errors without hiding the gallery", () => {
    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 1,
        artworks: [{ id: 1, title: "Test artwork" }],
      },
      loading: false,
      error: "",
    });

    mockedUseRemoveArtworkFromGallery.mockReturnValue({
      removeArtwork: mockRemoveArtwork,
      removingId: null,
      error: "Network error",
    });

    renderGalleryPage();

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not remove artwork: Network error",
    );

    expect(
      screen.getByRole("heading", { name: "My gallery" }),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Test artwork" }),
    ).toBeInTheDocument();

    expect(screen.getByText("1 artwork")).toBeInTheDocument();
  });

  it("disables removal actions while an artwork is being removed", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 2,
        artworks: [
          { id: 1, title: "First artwork" },
          { id: 2, title: "Second artwork" },
        ],
      },
      loading: false,
      error: "",
    });

    mockedUseRemoveArtworkFromGallery.mockReturnValue({
      removeArtwork: mockRemoveArtwork,
      removingId: 1,
      error: "",
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));

    const firstButton = screen.getByRole("button", {
      name: "Remove First artwork from this gallery",
    });

    const secondButton = screen.getByRole("button", {
      name: "Remove Second artwork from this gallery",
    });

    expect(firstButton).toBeDisabled();
    expect(firstButton).toHaveTextContent("Removing...");
    expect(secondButton).toBeDisabled();

    await user.click(secondButton);

    expect(mockRemoveArtwork).not.toHaveBeenCalled();
  });

  it("returns to the previous page when the last page becomes empty", async () => {
    const user = userEvent.setup();

    const firstPageArtworks = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      title: `Artwork ${index + 1}`,
    }));

    let artworkRemoved = false;

    mockedUseGallery.mockImplementation((_id, page) => ({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: artworkRemoved ? 12 : 13,
        artworks:
          page === 2 && !artworkRemoved
            ? [{ id: 13, title: "Last artwork" }]
            : firstPageArtworks,
      },
      loading: false,
      error: "",
    }));

    mockRemoveArtwork.mockImplementation(async () => {
      artworkRemoved = true;

      return {
        id: "test-gallery",
        userId: "owner",
        title: "My gallery",
        artworkIds: firstPageArtworks.map((artwork) => artwork.id),
      };
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(
      screen.getByRole("button", {
        name: "Remove Last artwork from this gallery",
      }),
    );

    expect(mockRemoveArtwork).toHaveBeenCalledExactlyOnceWith(
      "test-gallery",
      13,
    );

    expect(await screen.findByText("12 artworks")).toBeInTheDocument();

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 1, 12);

    expect(
      screen.queryByRole("heading", { name: "Last artwork" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Artwork 1" }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("button", { name: "Next" }),
    ).not.toBeInTheDocument();
  });

  it("clears the success message after six seconds", async () => {
    vi.useFakeTimers({
      toFake: ["setTimeout", "clearTimeout"],
    });

    try {
      mockedUseGallery.mockReturnValue({
        gallery: {
          id: "test-gallery",
          title: "My gallery",
          totalCount: 1,
          artworks: [{ id: 1, title: "Test artwork" }],
        },
        loading: false,
        error: "",
      });

      mockRemoveArtwork.mockResolvedValue({
        id: "test-gallery",
        userId: "owner",
        title: "My gallery",
        artworkIds: [],
      });

      renderGalleryPage();

      fireEvent.click(screen.getByRole("button", { name: "Edit gallery" }));

      await act(async () => {
        fireEvent.click(
          screen.getByRole("button", {
            name: "Remove Test artwork from this gallery",
          }),
        );
      });

      const message = '"Test artwork" was removed from this gallery.';

      expect(screen.getByText(message)).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(5999);
      });

      expect(screen.getByText(message)).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1);
      });

      expect(screen.queryByText(message)).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("renames the gallery and shows success feedback", async () => {
    const user = userEvent.setup();
    let galleryRenamed = false;

    mockedUseGallery.mockImplementation(() => ({
      gallery: {
        id: "test-gallery",
        title: galleryRenamed ? "Updated gallery" : "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    }));

    mockRenameGallery.mockImplementation(async () => {
      galleryRenamed = true;

      return {
        id: "test-gallery",
        userId: "owner",
        title: "Updated gallery",
        artworkIds: [],
      };
    });

    renderGalleryPage();

    expect(
      screen.queryByRole("textbox", { name: "Gallery name" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(screen.getByRole("button", { name: "Rename gallery" }));

    const input = screen.getByRole("textbox", { name: "Gallery name" });

    expect(input).toHaveValue("My gallery");

    await user.clear(input);
    await user.type(input, "Updated gallery");
    await user.click(screen.getByRole("button", { name: /^Save$/ }));

    expect(mockRenameGallery).toHaveBeenCalledExactlyOnceWith(
      "test-gallery",
      "Updated gallery",
    );

    expect(
      await screen.findByRole("heading", { name: "Updated gallery" }),
    ).toBeInTheDocument();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Gallery name updated.",
    );

    expect(
      screen.queryByRole("textbox", { name: "Gallery name" }),
    ).not.toBeInTheDocument();
  });

  it.each(["Cancel", "Escape"])(
    "cancels renaming with %s without saving",
    async (action) => {
      const user = userEvent.setup();

      mockedUseGallery.mockReturnValue({
        gallery: {
          id: "test-gallery",
          title: "My gallery",
          totalCount: 0,
          artworks: [],
        },
        loading: false,
        error: "",
      });

      renderGalleryPage();

      await user.click(screen.getByRole("button", { name: "Edit gallery" }));
      await user.click(screen.getByRole("button", { name: "Rename gallery" }));

      const input = screen.getByRole("textbox", { name: "Gallery name" });

      await user.clear(input);
      await user.type(input, "Unsaved name");

      if (action === "Cancel") {
        await user.click(screen.getByRole("button", { name: "Cancel" }));
      } else {
        await user.keyboard("{Escape}");
      }

      expect(mockRenameGallery).not.toHaveBeenCalled();

      expect(
        screen.getByRole("heading", { name: "My gallery" }),
      ).toBeInTheDocument();

      expect(
        screen.queryByRole("textbox", { name: "Gallery name" }),
      ).not.toBeInTheDocument();

      await user.click(screen.getByRole("button", { name: "Rename gallery" }));

      expect(screen.getByRole("textbox", { name: "Gallery name" })).toHaveValue(
        "My gallery",
      );
    },
  );

  it("keeps the name editor open and shows an error when renaming fails", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    });

    mockRenameGallery.mockResolvedValue(null);

    mockedUseRenameGalleryMutation.mockReturnValue({
      renameGallery: mockRenameGallery,
      renaming: false,
      error: "Network error",
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(screen.getByRole("button", { name: "Rename gallery" }));

    const input = screen.getByRole("textbox", { name: "Gallery name" });

    await user.clear(input);
    await user.type(input, "Updated gallery");
    await user.click(screen.getByRole("button", { name: /^Save$/ }));

    expect(mockRenameGallery).toHaveBeenCalledExactlyOnceWith(
      "test-gallery",
      "Updated gallery",
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not rename gallery: Network error",
    );

    expect(input).toHaveValue("Updated gallery");
    expect(input).toBeInTheDocument();

    expect(screen.getByRole("status")).not.toHaveTextContent(
      "Gallery name updated.",
    );

    expect(mockedUseGallery).toHaveBeenLastCalledWith("test-gallery", 1, 12);
  });

  it("cancels gallery deletion without deleting the gallery", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(screen.getByRole("button", { name: "Delete gallery" }));

    const dialog = screen.getByRole("dialog", { name: "Delete gallery?" });

    expect(dialog).toHaveTextContent("My gallery");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    expect(mockDeleteGallery).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(
      screen.queryByRole("dialog", { name: "Delete gallery?" }),
    ).not.toBeInTheDocument();

    expect(mockDeleteGallery).not.toHaveBeenCalled();

    expect(
      screen.getByRole("heading", { name: "My gallery" }),
    ).toBeInTheDocument();
  });

  it("deletes the gallery after confirmation and navigates to the profile", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    });

    mockDeleteGallery.mockResolvedValue("test-gallery");

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(screen.getByRole("button", { name: "Delete gallery" }));

    expect(mockDeleteGallery).not.toHaveBeenCalled();

    const dialog = screen.getByRole("dialog", { name: "Delete gallery?" });

    await user.click(
      within(dialog).getByRole("button", { name: "Delete gallery" }),
    );

    expect(mockDeleteGallery).toHaveBeenCalledExactlyOnceWith("test-gallery");

    expect(
      await screen.findByRole("heading", { name: "Profile page" }),
    ).toBeInTheDocument();

    expect(screen.getByText("Gallery deleted.")).toBeInTheDocument();
  });

  it("keeps the gallery and shows an error when deletion fails", async () => {
    const user = userEvent.setup();

    mockedUseGallery.mockReturnValue({
      gallery: {
        id: "test-gallery",
        title: "My gallery",
        totalCount: 0,
        artworks: [],
      },
      loading: false,
      error: "",
    });

    mockDeleteGallery.mockResolvedValue(null);

    mockedUseDeleteGallery.mockReturnValue({
      deleteGallery: mockDeleteGallery,
      deleting: false,
      error: "Network error",
    });

    renderGalleryPage();

    await user.click(screen.getByRole("button", { name: "Edit gallery" }));
    await user.click(screen.getByRole("button", { name: "Delete gallery" }));

    const dialog = screen.getByRole("dialog", { name: "Delete gallery?" });

    await user.click(
      within(dialog).getByRole("button", { name: "Delete gallery" }),
    );

    expect(mockDeleteGallery).toHaveBeenCalledExactlyOnceWith("test-gallery");

    expect(dialog).toBeInTheDocument();

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Could not delete gallery: Network error",
    );

    expect(
      screen.queryByRole("heading", { name: "Profile page" }),
    ).not.toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
  });
});
