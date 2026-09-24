import axios from "axios";

import { DataQualityFailure } from "../../application/errors/data-quality.failure";
import type {
  DataQualityListQuery,
  DataQualityRepository,
} from "../../domain/repositories/data-quality.repository";
import { toDataQualityPage, toDataQualityRegions } from "../adapters/data-quality.adapter";
import type { DataQualityApi } from "../api/data-quality.api";

export class DataQualityHttpRepository implements DataQualityRepository {
  constructor(private readonly api: DataQualityApi) {}

  async list(query: DataQualityListQuery) {
    try {
      return toDataQualityPage(query.kind, await this.api.list(query));
    } catch (error) {
      throw toDataQualityFailure(error);
    }
  }

  async listRegions() {
    try {
      return toDataQualityRegions(await this.api.listRegions());
    } catch (error) {
      throw toDataQualityFailure(error);
    }
  }
}

function toDataQualityFailure(error: unknown): DataQualityFailure {
  if (error instanceof DataQualityFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new DataQualityFailure("forbidden", "Data Quality request was forbidden.", {
      cause: error,
    });
  }

  return new DataQualityFailure("transient", "Data Quality request failed.", { cause: error });
}
