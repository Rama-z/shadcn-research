import { create } from "zustand";

interface MetadataBreadcrumbState {
  metadataId: string | null;
  label: string | null;
  clearBreadcrumb: (metadataId?: string) => void;
  setBreadcrumb: (metadataId: string, label: string) => void;
}

export const useMetadataBreadcrumbStore = create<MetadataBreadcrumbState>((set) => ({
  metadataId: null,
  label: null,
  clearBreadcrumb: (metadataId) =>
    set((state) => {
      if (metadataId && state.metadataId !== metadataId) {
        return state;
      }

      return { metadataId: null, label: null };
    }),
  setBreadcrumb: (metadataId, label) => set({ metadataId, label }),
}));
