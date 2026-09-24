import { useQuery } from "@tanstack/react-query";

import type {
  DataQualityListQuery,
  DataQualityRepository,
} from "../../domain/repositories/data-quality.repository";
import { createDataQualityQueries } from "./data-quality.queries";

export function createDataQualityHooks(repository: DataQualityRepository) {
  const queries = createDataQualityQueries(repository);

  return {
    useDataQualityList(query: DataQualityListQuery) {
      return useQuery(queries.list(query));
    },
    useDataQualityRegions() {
      return useQuery(queries.regions());
    },
  };
}
