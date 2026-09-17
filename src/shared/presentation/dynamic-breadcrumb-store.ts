import { create } from "zustand";

interface DynamicBreadcrumbState {
  path: string | null;
  label: string | null;
  clear: (path?: string) => void;
  set: (path: string, label: string) => void;
}

export const useDynamicBreadcrumbStore = create<DynamicBreadcrumbState>((set) => ({
  path: null,
  label: null,
  clear: (path) =>
    set((state) => {
      if (path && state.path !== path) return state;
      return { path: null, label: null };
    }),
  set: (path, label) => set({ path, label }),
}));
