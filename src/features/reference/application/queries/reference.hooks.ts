import { useEffect, useMemo, useState } from "react";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import type { ReferenceNetwork } from "../../domain/entities/reference-record";
import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceListQuery,
  ReferenceRepository,
} from "../../domain/repositories/reference.repository";
import { createReferenceQueries } from "./reference.queries";

export function createReferenceHooks(repository: ReferenceRepository) {
  const queries = createReferenceQueries(repository);

  function useReferenceNetworkList<N extends ReferenceNetwork>({
    enabled,
    network,
    query,
  }: {
    enabled?: boolean;
    network: N;
    query: ReferenceListQuery;
  }) {
    return useQuery({ ...queries.networkList(network, query), enabled });
  }

  function useCmZteList({ enabled, query }: { enabled?: boolean; query: ReferenceListQuery }) {
    return useQuery({ ...queries.cmZteList(query), enabled });
  }

  function useReferenceInfiniteFilterOptions<N extends ReferenceNetwork>({
    enabled,
    key,
    network,
    size = 20,
  }: {
    enabled?: boolean;
    key: ReferenceFilterKey<N>;
    network: N;
    size?: number;
  }) {
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search);
    const query = useInfiniteQuery({
      ...queries.networkFilter({ key, network, search: debouncedSearch, size }),
      enabled,
    });
    const options = useMemo(
      () => Array.from(new Set(query.data?.pages.flatMap((page) => page.values) ?? [])),
      [query.data]
    );

    return { ...query, options, search, setSearch };
  }

  function useCmZteInfiniteFilterOptions({
    enabled,
    key,
    size = 20,
  }: {
    enabled?: boolean;
    key: CmZteFilterKey;
    size?: number;
  }) {
    const [search, setSearch] = useState("");
    const debouncedSearch = useDebouncedValue(search);
    const query = useInfiniteQuery({
      ...queries.cmZteFilter({ key, search: debouncedSearch, size }),
      enabled,
    });
    const options = useMemo(
      () => Array.from(new Set(query.data?.pages.flatMap((page) => page.values) ?? [])),
      [query.data]
    );

    return { ...query, options, search, setSearch };
  }

  return {
    useCmZteInfiniteFilterOptions,
    useCmZteList,
    useReferenceInfiniteFilterOptions,
    useReferenceNetworkList,
  };
}

function useDebouncedValue<T>(value: T, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timeout);
  }, [delay, value]);

  return debouncedValue;
}
