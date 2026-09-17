import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import GuidelinePage from "./guideline.page";

const writeTextMock = vi.fn();

beforeEach(() => {
  writeTextMock.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: writeTextMock },
  });
});

describe("GuidelinePage", () => {
  it("shows guide details and supports searching reference content", () => {
    render(<GuidelinePage />);

    expect(
      screen.getByRole("heading", { name: "Manage CDC Connector from a Single Dashboard" })
    ).toBeInTheDocument();
    expect(screen.getByText("Login")).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Show Detail" })[0]);
    expect(screen.getByText("Access CDC Dashboard")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Option & Field References" }));
    expect(screen.getByText("Dashboard CDC")).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText("Search references...");
    fireEvent.change(searchInput, { target: { value: "status" } });
    fireEvent.click(screen.getByRole("button", { name: "Search references" }));
    expect(screen.getAllByText(/Status/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Match/).length).toBeGreaterThan(0);
  });

  it("supports implementation query expansion and copying", async () => {
    render(<GuidelinePage />);

    fireEvent.click(screen.getByRole("button", { name: "Implementation Guide Database" }));
    expect(screen.getByText("PostgreSQL")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Show Detail" })[0]);

    expect(screen.getByText("Query")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Copy query" }));

    await waitFor(() => expect(writeTextMock).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Query copied" })).toBeInTheDocument()
    );
  });

  it("renders an empty state for a query with no matching guide", () => {
    render(<GuidelinePage />);

    const searchInput = screen.getByPlaceholderText("Search references...");
    fireEvent.change(searchInput, { target: { value: "value-that-does-not-exist" } });
    fireEvent.click(screen.getByRole("button", { name: "Search references" }));

    expect(screen.getByText("We couldn't find a match")).toBeInTheDocument();
    expect(screen.getByText(/Your search didn't return any matches/)).toBeInTheDocument();
  });
});
