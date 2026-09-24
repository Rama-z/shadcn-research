import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getMock } = vi.hoisted(() => ({ getMock: vi.fn() }));

vi.mock("@/lib/axios", () => ({
  axiosInstance: { get: getMock },
}));

import { ActivityLogPage } from "./activity-log-page";
import { formatActivityDate } from "../activity-log.constants";

const renderPage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ActivityLogPage />
    </QueryClientProvider>
  );
};

describe("Activity Log screen", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-09-14T12:00:00.000Z"));
    getMock.mockReset().mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: 17,
              username: "alice",
              activityLog: "Updated a role",
              activityDate: "2026-09-10T08:44:59.308Z",
            },
          ],
          totalPages: 4,
          totalElements: 31,
          number: 0,
          numberOfElements: 1,
          size: 10,
          pageable: {
            offset: 0,
            pageNumber: 0,
            pageSize: 10,
            paged: true,
            sort: { empty: true, sorted: false, unsorted: true },
          },
          sort: { empty: true, sorted: false, unsorted: true },
        },
        status: 200,
        message: null,
      },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads the first page for the rolling seven-day range", async () => {
    renderPage();

    expect(screen.getAllByRole("heading", { name: "Activity Log" })).toHaveLength(2);
    expect(screen.getByText("View system activity and audit logs.")).toBeInTheDocument();
    expect(await screen.findByText("alice")).toBeInTheDocument();
    expect(screen.getByText("Updated a role")).toBeInTheDocument();
    expect(
      screen.getByText(formatActivityDate(new Date("2026-09-10T08:44:59.308Z")))
    ).toBeInTheDocument();
    expect(screen.getByText("Showing 1 to 10 of 31 entries")).toBeInTheDocument();

    await waitFor(() => {
      expect(getMock).toHaveBeenCalledWith("/user/api/activities", {
        params: {
          pageNumber: 0,
          pageSize: 10,
          startTimestamp: new Date("2026-09-07T12:00:00.000Z").getTime(),
          endTimestamp: new Date("2026-09-14T12:00:00.000Z").getTime(),
        },
      });
    });
  });

  it("maps search, sorting, pagination, and refresh interactions to requests", async () => {
    renderPage();
    expect(await screen.findByText("alice")).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Type your keyword here"), {
      target: { value: "role" },
    });
    await waitFor(() => {
      expect(getMock).toHaveBeenCalledWith(
        "/user/api/activities",
        expect.objectContaining({
          params: expect.objectContaining({ smartSearch: "role" }),
        })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Activity" }));
    await waitFor(() => {
      expect(getMock).toHaveBeenCalledWith(
        "/user/api/activities",
        expect.objectContaining({
          params: expect.objectContaining({
            smartSearch: "role",
            sortBy: "activityLog",
            sortDirection: "ASC",
          }),
        })
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      expect(getMock).toHaveBeenCalledWith(
        "/user/api/activities",
        expect.objectContaining({ params: expect.objectContaining({ pageNumber: 1 }) })
      );
    });

    const callsBeforeRefresh = getMock.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Refresh table data" }));
    await waitFor(() => expect(getMock.mock.calls.length).toBeGreaterThan(callsBeforeRefresh));
  });

  it("shows the established loading state while a request is pending", () => {
    getMock.mockReturnValue(new Promise(() => {}));

    renderPage();

    expect(screen.getByText("Loading data...")).toBeInTheDocument();
  });

  it("preserves the legacy empty state when loading fails", async () => {
    getMock.mockRejectedValue(new Error("network unavailable"));

    renderPage();

    expect(await screen.findByText("It's a bit empty here")).toBeInTheDocument();
  });
});
