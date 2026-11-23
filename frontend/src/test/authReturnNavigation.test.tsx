import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import Login from "../pages/LoginPage";
import CreateAccount from "../pages/CreateAccountPage";

const { login, register } = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
}));

vi.mock("../hooks/auth/useLogin", () => ({
  useLogin: () => ({ login, isSubmitting: false, error: "" }),
}));

vi.mock("../hooks/auth/useRegister", () => ({
  useRegister: () => ({ register, isSubmitting: false, error: "" }),
}));

function Destination() {
  const location = useLocation();

  return (
    <>
      <h1>Returned to application</h1>
      <output aria-label="Return URL">
        {location.pathname}
        {location.search}
      </output>
      <output aria-label="Return state">
        {JSON.stringify(location.state)}
      </output>
    </>
  );
}

function renderLogin(fromCatalogue: boolean) {
  render(
    <MemoryRouter
      initialEntries={[
        {
          pathname: "/login",
          state: {
            pendingArtworkId: 123,
            returnToCatalogue: fromCatalogue,
            from: "/?search=flowers&page=2",
            showFilters: true,
          },
        },
      ]}
    >
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/create-account" element={<CreateAccount />} />
        <Route path="/" element={<Destination />} />
        <Route path="/artworks/:id" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("authentication with a pending gallery action", () => {
  beforeEach(() => {
    login.mockReset().mockResolvedValue(true);
    register.mockReset().mockResolvedValue(true);
  });

  it.each([
    { fromCatalogue: true, mode: "login" },
    { fromCatalogue: false, mode: "login" },
    { fromCatalogue: true, mode: "register" },
    { fromCatalogue: false, mode: "register" },
  ])(
    "returns correctly with $mode and catalogue origin $fromCatalogue",
    async ({ fromCatalogue, mode }) => {
      const user = userEvent.setup();
      renderLogin(fromCatalogue);

      await user.click(screen.getByRole("link", { name: "Create account" }));
      await user.click(screen.getByRole("link", { name: "Login" }));

      if (mode === "register") {
        await user.click(screen.getByRole("link", { name: "Create account" }));
      }

      await user.type(screen.getByLabelText("Username"), "test-user");
      await user.type(screen.getByLabelText("Password"), "TestPassword123!");
      await user.click(
        screen.getByRole("button", {
          name: mode === "register" ? "Create account" : "Login",
        }),
      );

      await screen.findByRole("heading", { name: "Returned to application" });

      expect(mode === "register" ? register : login).toHaveBeenCalledWith(
        "test-user",
        "TestPassword123!",
      );

      expect(screen.getByLabelText("Return URL")).toHaveTextContent(
        fromCatalogue ? "/?search=flowers&page=2" : "/artworks/123",
      );

      const state = JSON.parse(
        screen.getByLabelText("Return state").textContent ?? "{}",
      );

      expect(state).toMatchObject({
        openGallery: true,
        showFilters: true,
      });

      if (fromCatalogue) {
        expect(state.pendingArtworkId).toBe(123);
      } else {
        expect(state.from).toBe("/?search=flowers&page=2");
      }
    },
  );

  it("keeps the pending action after a failed login", async () => {
    login.mockResolvedValueOnce(false);
    const user = userEvent.setup();
    renderLogin(true);

    await user.type(screen.getByLabelText("Username"), "test-user");
    await user.type(screen.getByLabelText("Password"), "TestPassword123!");
    await user.click(screen.getByRole("button", { name: "Login" }));

    expect(screen.getByRole("heading", { name: "Login" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Login" }));
    await screen.findByRole("heading", { name: "Returned to application" });

    expect(login).toHaveBeenCalledTimes(2);
    expect(screen.getByLabelText("Return URL")).toHaveTextContent(
      "/?search=flowers&page=2",
    );
    expect(
      JSON.parse(screen.getByLabelText("Return state").textContent ?? "{}"),
    ).toMatchObject({
      pendingArtworkId: 123,
      openGallery: true,
    });
  });
});
