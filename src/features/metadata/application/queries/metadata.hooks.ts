import { useEffect, useState } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { MetadataRepository } from "../../domain/repositories/metadata.repository";
import { createMetadataMutations } from "./metadata.mutations";
import { createMetadataQueries, metadataKeys } from "./metadata.queries";

export function createMetadataHooks(repository: MetadataRepository) {
  const queries = createMetadataQueries(repository);
  const mutations = createMetadataMutations(repository);

  return {
    useMetadataCatalog(search = "") {
      const debouncedSearch = useDebouncedValue(search.trim(), 400);
      return useQuery(queries.catalog({ search: debouncedSearch }));
    },
    useMetadataDetailSearch(search: string, type: string, vendor: string) {
      const trimmedSearch = search.trim();
      const debouncedSearch = useDebouncedValue(trimmedSearch, 400);
      const query = useQuery({
        ...queries.detailSearch({ search: debouncedSearch, type, vendor }),
        enabled: Boolean(debouncedSearch && type && vendor),
      });

      return { ...query, isDebouncing: trimmedSearch !== debouncedSearch };
    },
    useMetadataFormOptions() {
      return useQuery(queries.formOptions());
    },
    useCreateMetadata() {
      const queryClient = useQueryClient();

      return useMutation({
        ...mutations.create(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: metadataKeys.all }),
      });
    },
    useUpdateMetadata() {
      const queryClient = useQueryClient();

      return useMutation({
        ...mutations.update(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: metadataKeys.all }),
      });
    },
    useDeleteMetadata() {
      const queryClient = useQueryClient();

      return useMutation({
        ...mutations.delete(),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: metadataKeys.all }),
      });
    },
  };
}

function useDebouncedValue<T>(value: T, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timeout);
  }, [delay, value]);

  return debouncedValue;
}
