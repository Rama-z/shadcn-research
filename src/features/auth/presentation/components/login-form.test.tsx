import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { loginMock, navigateMock, toggleThemeMock, useAuthMock, useThemeStoreMock } = vi.hoisted(
  () => ({
    loginMock: vi.fn(),
    navigateMock: vi.fn(),
    toggleThemeMock: vi.fn(),
    useAuthMock: vi.fn(),
    useThemeStoreMock: vi.fn(),
  })
);

vi.mock("../auth-context", () => ({
  useAuth: useAuthMock,
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("@/store/theme-store", () => ({
  useThemeStore: useThemeStoreMock,
}));

vi.mock("@/components/organisms/svg-resource/unem-logo/UnemLogo", () => ({
  UnemLogo: () => <span>UNEM Logo</span>,
}));

vi.mock("./animated", () => ({
  HtmlBackground: () => <iframe title="Animated glow background" />,
}));

import { LoginForm } from "./login-form";

beforeEach(() => {
  loginMock.mockReset().mockResolvedValue(undefined);
  navigateMock.mockReset().mockResolvedValue(undefined);
  toggleThemeMock.mockReset();
  useAuthMock.mockReset().mockReturnValue({ login: loginMock });
  useThemeStoreMock.mockReset().mockReturnValue({ theme: "dark", toggleTheme: toggleThemeMock });
});

describe("LoginForm", () => {
  it("renders fields, toggles password visibility, and switches theme", () => {
    render(<LoginForm />);

    expect(screen.getByRole("heading", { name: "Log In to your Account" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Enter your username")).toBeInTheDocument();
    const passwordInput = screen.getByPlaceholderText("Enter your password");
    expect(passwordInput).toHaveAttribute("type", "password");

    const passwordToggle = passwordInput.parentElement?.querySelector("button");
    if (!passwordToggle) throw new Error("Password visibility button is missing");
    fireEvent.click(passwordToggle);
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: "Switch to light theme" }));
    expect(toggleThemeMock).toHaveBeenCalledOnce();
  });

  it("submits valid credentials", async () => {
    render(<LoginForm />);

    fireEvent.change(screen.getByPlaceholderText("Enter your username"), {
      target: { value: "alice" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() =>
      expect(loginMock).toHaveBeenCalledWith({ username: "alice", password: "secret" })
    );
  });

  it("shows validation messages for empty fields and API errors", async () => {
    render(<LoginForm />);

    fireEvent.click(screen.getByRole("button", { name: "Log in" }));
    await waitFor(() =>
      expect(screen.getAllByText("Username is required").length).toBeGreaterThan(0)
    );
    expect(screen.getAllByText("Password is required").length).toBeGreaterThan(0);
    expect(loginMock).not.toHaveBeenCalled();

    loginMock.mockRejectedValueOnce({
      response: { data: { message: "Invalid credentials" } },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your username"), {
      target: { value: "alice" },
    });
    fireEvent.change(screen.getByPlaceholderText("Enter your password"), {
      target: { value: "wrong" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    await waitFor(() => expect(screen.getByText("Invalid credentials")).toBeInTheDocument());
  });
});
