import type {
  ActivityLogQuery,
  ActivityLogRepository,
} from "../../domain/repositories/activity-log.repository";
import { toActivityLogPage } from "../adapters/activity-log.adapter";
import type { ActivityLogApi } from "../api/activity-log.api";

export class ActivityLogHttpRepository implements ActivityLogRepository {
  constructor(private readonly api: ActivityLogApi) {}

  async list(query: ActivityLogQuery) {
    return toActivityLogPage(await this.api.list(query));
  }
}
