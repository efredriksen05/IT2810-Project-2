import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import Login from "../pages/LoginPage";
import LoginRequiredDialog from "../components/auth/LoginRequiredDialog";
import ProfileOptionsMenu from "../components/profile/ProfileOptionsMenu";
import { TEST_USER, isTestUser } from "../lib/testUser";

const login = vi.fn<(username: string, password: string) => Promise<boolean>>();
vi.mock("../hooks/auth/useLogin", () => ({
  useLogin: () => ({ login, isSubmitting: false, error: "" }),
}));

beforeEach(() => {
  login.mockReset().mockResolvedValue(true);
});

describe("shared test account", () => {
  it("shows the credentials and logs in from the login page", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<h1>Profile</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText(TEST_USER.username)).toBeInTheDocument();
    expect(screen.getByText(TEST_USER.password)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Use test account" }));

    expect(login).toHaveBeenCalledWith(TEST_USER.username, TEST_USER.password);
    expect(
      await screen.findByRole("heading", { name: "Profile" }),
    ).toBeInTheDocument();
  });

  it("stays on the login page when the test login fails", async () => {
    const user = userEvent.setup();
    login.mockResolvedValue(false);
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/profile" element={<h1>Profile</h1>} />
        </Routes>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Use test account" }));

    expect(screen.getByRole("heading", { name: "Login" })).toBeInTheDocument();
  });

  it("continues from the login-required dialog after a test login", async () => {
    const user = userEvent.setup();
    const onLoggedIn = vi.fn();
    const onLogin = vi.fn();
    render(
      <LoginRequiredDialog
        onClose={vi.fn()}
        onLogin={onLogin}
        onLoggedIn={onLoggedIn}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Use test account" }));

    expect(login).toHaveBeenCalledWith(TEST_USER.username, TEST_USER.password);
    expect(onLoggedIn).toHaveBeenCalledOnce();
    expect(onLogin).not.toHaveBeenCalled();
  });

  it("only offers account deletion when a delete action is given", async () => {
    const user = userEvent.setup();
    const props = {
      buttonRef: createRef<HTMLButtonElement>(),
      onEdit: vi.fn(),
      onLogout: vi.fn(),
    };
    const { rerender } = render(
      <ProfileOptionsMenu {...props} onDeleteAccount={vi.fn()} />,
    );
    await user.click(screen.getByRole("button", { name: /options/i }));
    expect(
      screen.getByRole("button", { name: "Delete account" }),
    ).toBeInTheDocument();

    rerender(<ProfileOptionsMenu {...props} />);
    expect(
      screen.queryByRole("button", { name: "Delete account" }),
    ).not.toBeInTheDocument();
  });

  it("recognises the test account regardless of letter case", () => {
    expect(isTestUser("vangoggi ")).toBe(true);
    expect(isTestUser("VanGoggi")).toBe(true);
    expect(isTestUser("alice")).toBe(false);
    expect(isTestUser(undefined)).toBe(false);
  });
});
