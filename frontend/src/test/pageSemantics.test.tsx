import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import ArtworkDetails from "../components/artwork/ArtworkDetails";
import GalleryCard from "../components/gallery/GalleryCard";
import Hero from "../components/catalogue/Hero";
import { useAuthStore } from "../store/authStore";

afterEach(() => {
  useAuthStore.setState({ token: null });
});

describe("page semantics", () => {
  it("lists artwork details as terms and descriptions", () => {
    render(
      <ArtworkDetails
        artwork={{
          id: 1,
          title: "Irises",
          medium: "Oil on canvas",
          city: "Saint-Rémy",
          country: "France",
          culture: null,
        }}
      />,
    );

    const terms = screen.getAllByRole("term").map((term) => term.textContent);
    const descriptions = screen
      .getAllByRole("definition")
      .map((description) => description.textContent);
    expect(terms).toEqual(["Medium", "Place"]);
    expect(descriptions).toEqual(["Oil on canvas", "Saint-Rémy, France"]);
  });

  it("uses a level three heading for gallery cards under the profile heading", () => {
    render(
      <MemoryRouter>
        <GalleryCard
          id="1"
          title="Inspiration"
          artworkCount={6}
          imageUrls={[]}
        />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "Inspiration" }),
    ).toBeInTheDocument();
  });

  it("names the hero actions by their visible text", () => {
    render(
      <MemoryRouter>
        <Hero onExploreClick={() => {}} />
      </MemoryRouter>,
    );

    const actions = screen.getByRole("group", { name: "Explore Artex" });
    expect(
      within(actions).getByRole("link", { name: "Log in" }),
    ).toHaveAttribute("href", "/login");
    expect(
      screen.getByRole("button", { name: "Explore the collection" }),
    ).toBeInTheDocument();
  });
});
