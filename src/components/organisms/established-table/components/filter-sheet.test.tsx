import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { TFilterOptions, TFilters } from "@/shared";

import { FilterSheet } from "./filter-sheet";

const filterOptions: TFilterOptions = {
  region: {
    label: "Region",
    options: ["JAWA", "SUMATERA"],
    variant: "checkbox",
    showBadge: true,
  },
  status: {
    label: "Status",
    options: ["ACTIVE", "INACTIVE"],
    variant: "radio",
  },
  vendor: {
    label: "Vendor",
    options: ["HUAWEI", "NOKIA"],
    variant: "dropdown",
  },
};

const draft: TFilters<typeof filterOptions> = {
  region: ["JAWA"],
  status: [],
  vendor: [],
};

describe("FilterSheet", () => {
  it("renders checkbox, radio, and single-select filters", () => {
    const toggleValue = vi.fn();
    const handleApply = vi.fn();
    const handleReset = vi.fn();

    render(
      <FilterSheet
        open
        filterOptions={filterOptions}
        filterKeys={["region", "status", "vendor"]}
        draft={draft}
        toggleValue={toggleValue}
        handleApply={handleApply}
        handleReset={handleReset}
        handleOpenChange={vi.fn()}
      />
    );

    expect(screen.getByRole("dialog")).toHaveTextContent("Filters");
    fireEvent.click(screen.getByRole("checkbox", { name: "SUMATERA" }));
    expect(toggleValue).toHaveBeenCalledWith("region", "SUMATERA");

    fireEvent.click(screen.getByRole("radio", { name: "ACTIVE" }));
    expect(toggleValue).toHaveBeenCalledWith("status", "ACTIVE");

    const vendorTrigger = screen.getByRole("combobox");
    fireEvent.click(vendorTrigger);
    fireEvent.click(screen.getByRole("option", { name: "NOKIA" }));
    expect(toggleValue).toHaveBeenCalledWith("vendor", "NOKIA");

    fireEvent.click(screen.getByRole("button", { name: "Reset Filters" }));
    fireEvent.click(screen.getByRole("button", { name: "Apply Filters" }));
    expect(handleReset).toHaveBeenCalledOnce();
    expect(handleApply).toHaveBeenCalledOnce();
  });

  it("supports searchable multiple dropdowns and infinite loading", () => {
    const onSearch = vi.fn();
    const onLoadMore = vi.fn();
    const toggleValue = vi.fn();
    const options: TFilterOptions = {
      vendor: {
        label: "Vendor",
        options: ["HUAWEI"],
        variant: "dropdown",
        multiple: true,
        searchValue: "",
        onSearch,
        onLoadMore,
        hasMore: true,
        isFetchingMore: false,
      },
    };

    render(
      <FilterSheet
        open
        filterOptions={{
          ...options,
          empty: {
            label: "Empty",
            options: [],
            variant: "dropdown",
            multiple: true,
            searchValue: "missing",
          },
          loading: {
            label: "Loading",
            options: [],
            variant: "dropdown",
            multiple: true,
            isLoading: true,
          },
        }}
        filterKeys={["vendor", "empty", "loading"]}
        draft={{ vendor: [], empty: [], loading: [] }}
        toggleValue={toggleValue}
        handleApply={vi.fn()}
        handleReset={vi.fn()}
        handleOpenChange={vi.fn()}
      />
    );

    fireEvent.pointerDown(screen.getByRole("button", { name: "Select Vendor" }), { button: 0 });
    fireEvent.change(screen.getByPlaceholderText("Search Vendor"), {
      target: { value: "hua" },
    });
    expect(onSearch).toHaveBeenCalledWith("hua");
    fireEvent.click(screen.getByRole("menuitemcheckbox", { name: "HUAWEI" }));
    expect(toggleValue).toHaveBeenCalledWith("vendor", "HUAWEI");

    const menu = screen.getByRole("menu");
    Object.defineProperties(menu, {
      scrollTop: { configurable: true, value: 100 },
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 180 },
    });
    fireEvent.scroll(menu);
    expect(onLoadMore).toHaveBeenCalledOnce();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Select Empty" }), { button: 0 });
    expect(screen.getByText("Search Not Found")).toBeInTheDocument();
    fireEvent.pointerDown(screen.getByRole("button", { name: "Select Empty" }), { button: 0 });
    fireEvent.pointerDown(screen.getByRole("button", { name: "Select Loading" }), { button: 0 });
    expect(screen.getByText("Loading Options")).toBeInTheDocument();
  });
});
