import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import GalleryPage from "../pages/GalleryPage";
import { useGallery } from "../hooks/useGallery";
import userEvent from "@testing-library/user-event";

vi.mock("../hooks/useGallery", () => ({
  useGallery: vi.fn(),
}));

const mockedUseGallery = vi.mocked(useGallery);

function renderGalleryPage() {
  return render(
    <MemoryRouter initialEntries={["/galleries/test-gallery"]}>
      <Routes>
        <Route path="/galleries/:id" element={<GalleryPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("GalleryPage", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("shows a loading message while fetching the gallery", () => {
    mockedUseGallery.mockReturnValue({
      gallery: null,
      loading: true,
      error: "",
    });

    renderGalleryPage();

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading gallery...",
    );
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

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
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

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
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

    expect(mockedUseGallery).toHaveBeenLastCalledWith(
      "test-gallery",
      2,
      12,
    );
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Previous" }));

    expect(mockedUseGallery).toHaveBeenLastCalledWith(
      "test-gallery",
      1,
      12,
    );
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next" })).toBeEnabled();
  });
});