import { useQuery } from "@tanstack/react-query";
import { useDebounce } from "@/shared";

import { metadataQueries } from "./metadata.queries";

export function useMetadataCatalog(search = "") {
  const debouncedSearch = useDebounce(search.trim(), 400);
  return useQuery(metadataQueries.catalog({ search: debouncedSearch }));
}
