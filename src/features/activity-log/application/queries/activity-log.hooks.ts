import { useQuery } from "@tanstack/react-query";

import type {
  ActivityLogQuery,
  ActivityLogRepository,
} from "../../domain/repositories/activity-log.repository";
import { createActivityLogQueries } from "./activity-log.queries";

export function createActivityLogHooks(repository: ActivityLogRepository) {
  const queries = createActivityLogQueries(repository);

  return {
    useActivityLogList(query: ActivityLogQuery) {
      return useQuery(queries.list(query));
    },
  };
}
