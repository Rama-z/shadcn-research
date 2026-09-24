import axios from "axios";

import { ReferenceFailure } from "../../application/errors/reference.failure";
import type { ReferenceNetwork } from "../../domain/entities/reference-record";
import type {
  CmZteFilterKey,
  ReferenceFilterKey,
  ReferenceFilterQuery,
  ReferenceListQuery,
  ReferenceRepository,
} from "../../domain/repositories/reference.repository";
import type { ReferenceApi } from "../api/reference.api";
import {
  toCmZtePage,
  toReferenceFilterPage,
  toReferenceNetworkPage,
} from "../adapters/reference.adapter";

export class ReferenceHttpRepository implements ReferenceRepository {
  constructor(private readonly api: ReferenceApi) {}

  async listNetwork<N extends ReferenceNetwork>(network: N, query: ReferenceListQuery) {
    try {
      return toReferenceNetworkPage(network, await this.api.listNetwork(network, query));
    } catch (error) {
      throw toReferenceFailure(error);
    }
  }

  async listCmZte(query: ReferenceListQuery) {
    try {
      return toCmZtePage(await this.api.listCmZte(query));
    } catch (error) {
      throw toReferenceFailure(error);
    }
  }

  async listNetworkFilter<N extends ReferenceNetwork>(
    network: N,
    key: ReferenceFilterKey<N>,
    query: ReferenceFilterQuery
  ) {
    try {
      return toReferenceFilterPage(await this.api.listNetworkFilter(network, key, query));
    } catch (error) {
      throw toReferenceFailure(error);
    }
  }

  async listCmZteFilter(key: CmZteFilterKey, query: ReferenceFilterQuery) {
    try {
      return toReferenceFilterPage(await this.api.listCmZteFilter(key, query));
    } catch (error) {
      throw toReferenceFailure(error);
    }
  }
}

function toReferenceFailure(error: unknown): ReferenceFailure {
  if (error instanceof ReferenceFailure) return error;

  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new ReferenceFailure("forbidden", "Reference request was forbidden.", { cause: error });
  }

  return new ReferenceFailure("transient", "Reference request failed.", { cause: error });
}
