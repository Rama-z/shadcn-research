import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useGuidelineNavigation } from "./guideline-navigation.hook";

describe("CDC guideline navigation", () => {
  it("selects catalogs and filters their typed content", () => {
    const { result } = renderHook(() => useGuidelineNavigation());
    expect(result.current.filteredGuidelines[0]?.id).toBe("login");

    act(() => result.current.setActiveTab("reference"));
    act(() => result.current.changeSearch("status"));
    act(() => result.current.submitSearch());

    expect(result.current.searchIsActive).toBe(true);
    expect(result.current.filteredGuidelines.length).toBeGreaterThan(0);
    expect(
      result.current.filteredGuidelines.some(
        (guide) =>
          guide.title.toLowerCase().includes("status") ||
          guide.searchMatchedSections?.some((section) =>
            section.rows.some((row) => row.state.toLowerCase().includes("status"))
          )
      )
    ).toBe(true);
  });

  it("navigates user and troubleshooting detail catalogs", () => {
    const { result } = renderHook(() => useGuidelineNavigation());
    act(() => result.current.openUserGuideDetail("login", 0));
    expect(result.current.selectedUserGuideDetail?.detail.title).toBe("Access CDC Dashboard");
    act(() => result.current.closeUserGuideDetail());
    expect(result.current.selectedUserGuideDetail).toBeNull();

    act(() => result.current.setActiveTab("troubleshooting"));
    const guide = result.current.filteredGuidelines.find((item) => item.details.length > 0);
    if (!guide) throw new Error("Troubleshooting catalog is empty");
    act(() => result.current.openTroubleshootingDetail(guide.id, guide.details[0].title));
    expect(result.current.selectedTroubleshootingDetail?.detail.title).toBe(guide.details[0].title);
  });
});
