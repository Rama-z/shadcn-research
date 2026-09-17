import axios from "axios";

import { MetadataFailure } from "../application/metadata.failure";
import type { MetadataCatalogQuery, MetadataGateway } from "../application/metadata.gateway";
import { toMetadataGroups, toMetadataPage } from "./metadata.mapper";

const METADATA_ENDPOINT = "/reference/api/v1/metadata-reference/search";
const METADATA_PAGE_SIZE = 10;

export interface MetadataHttpClient {
  get(url: string, config: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
}

export function createMetadataHttpGateway(httpClient: MetadataHttpClient): MetadataGateway {
  return {
    async listCatalog(query) {
      try {
        const firstPage = await loadPage(httpClient, query, 0);
        const remainingPages = await Promise.all(
          Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, (_, index) =>
            loadPage(httpClient, query, index + 1)
          )
        );
        return toMetadataGroups([
          ...firstPage.content,
          ...remainingPages.flatMap((page) => page.content),
        ]);
      } catch (error) {
        throw toMetadataFailure(error);
      }
    },
  };
}

async function loadPage(client: MetadataHttpClient, query: MetadataCatalogQuery, page: number) {
  const response = await client.get(METADATA_ENDPOINT, {
    params: {
      page,
      size: METADATA_PAGE_SIZE,
      ...(query.search ? { keyword: query.search } : {}),
    },
  });
  return toMetadataPage(response.data);
}

function toMetadataFailure(error: unknown): MetadataFailure {
  if (error instanceof MetadataFailure) return error;
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new MetadataFailure("forbidden", "Metadata request was forbidden.", { cause: error });
  }
  return new MetadataFailure("transient", "Metadata request failed.", { cause: error });
}
