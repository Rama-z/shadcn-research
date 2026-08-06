import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMediaQuery } from "./use-media-query";

type MediaController = {
  media: MediaQueryList;
  setMatches: (value: boolean) => void;
  emitChange: () => void;
};

function createMediaController(initialMatches: boolean): MediaController {
  let matches = initialMatches;
  const listeners = new Set<EventListener>();

  const media = {
    get matches() {
      return matches;
    },
    addEventListener: vi.fn((_type: string, listener: EventListener) => {
      listeners.add(listener);
    }),
    removeEventListener: vi.fn((_type: string, listener: EventListener) => {
      listeners.delete(listener);
    }),
  } as unknown as MediaQueryList;

  return {
    media,
    setMatches: (value) => {
      matches = value;
    },
    emitChange: () => {
      listeners.forEach((listener) => listener(new Event("change")));
    },
  };
}

describe("useMediaQuery", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads the initial match and reacts to media changes", () => {
    const controller = createMediaController(true);
    const matchMediaMock = vi.fn(() => controller.media);
    vi.stubGlobal("matchMedia", matchMediaMock);

    const { result } = renderHook(() => useMediaQuery("(min-width: 800px)"));

    expect(result.current).toBe(true);
    expect(matchMediaMock).toHaveBeenCalledWith("(min-width: 800px)");
    expect(controller.media.addEventListener).toHaveBeenCalledWith("change", expect.any(Function));

    act(() => {
      controller.setMatches(false);
      controller.emitChange();
    });

    expect(result.current).toBe(false);
  });

  it("removes the old listener when the query changes and on unmount", () => {
    const first = createMediaController(false);
    const second = createMediaController(true);
    const matchMediaMock = vi.fn((query: string) =>
      query === "(min-width: 800px)" ? first.media : second.media
    );
    vi.stubGlobal("matchMedia", matchMediaMock);

    const { result, rerender, unmount } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: "(min-width: 800px)" },
    });

    rerender({ query: "(prefers-reduced-motion)" });
    expect(result.current).toBe(false);
    expect(first.media.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));

    act(() => {
      second.emitChange();
    });
    expect(result.current).toBe(true);

    unmount();
    expect(second.media.removeEventListener).toHaveBeenCalledWith("change", expect.any(Function));
  });
});
