import { useEffect, useMemo, useState } from "react";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceListQuery,
} from "../application/reference.gateway";
import type { ReferenceNetwork } from "../domain/reference-record";
import { referenceQueries } from "./reference.queries";

export function useReferenceNetworkList<N extends ReferenceNetwork>({
  enabled,
  network,
  query,
}: {
  enabled?: boolean;
  network: N;
  query: ReferenceListQuery;
}) {
  return useQuery({ ...referenceQueries.networkList(network, query), enabled });
}

export function useCmZteList({ enabled, query }: { enabled?: boolean; query: ReferenceListQuery }) {
  return useQuery({ ...referenceQueries.cmZteList(query), enabled });
}

export function useReferenceInfiniteFilterOptions<N extends ReferenceNetwork>({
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
    ...referenceQueries.networkFilter({ key, network, search: debouncedSearch, size }),
    enabled,
  });
  const options = useMemo(
    () => Array.from(new Set(query.data?.pages.flatMap((page) => page.values) ?? [])),
    [query.data]
  );

  return { ...query, options, search, setSearch };
}

export function useCmZteInfiniteFilterOptions({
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
    ...referenceQueries.cmZteFilter({ key, search: debouncedSearch, size }),
    enabled,
  });
  const options = useMemo(
    () => Array.from(new Set(query.data?.pages.flatMap((page) => page.values) ?? [])),
    [query.data]
  );

  return { ...query, options, search, setSearch };
}

export function useDebouncedValue<T>(value: T, delay = 400) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);
    return () => window.clearTimeout(timeout);
  }, [delay, value]);

  return debouncedValue;
}
