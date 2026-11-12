import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import Login from "../pages/LoginPage";

vi.mock("../hooks/auth/useLogin", () => ({
  useLogin: () => ({ login: async () => true, isSubmitting: false, error: "" }),
}));

function ProfileWithBrowserBack() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Browser back</button>;
}

describe("login navigation", () => {
  it("returns to the catalogue instead of login after successful authentication", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/", "/login"]} initialIndex={1}>
        <Routes>
          <Route path="/" element={<h1>Artwork catalogue</h1>} />
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<ProfileWithBrowserBack />} />
        </Routes>
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText("Username"), "test-user");
    await user.type(screen.getByLabelText("Password"), "TestPassword123!");
    await user.click(
      screen.getByRole("button", { name: "Login" }),
    );
    await user.click(
      await screen.findByRole("button", { name: "Browser back" }),
    );
    expect(
      screen.getByRole("heading", { name: "Artwork catalogue" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Login" }),
    ).not.toBeInTheDocument();
  });
});
