import type {
  CreateMetadataInput,
  MetadataCatalogQuery,
} from "../../domain/repositories/metadata.repository";

const METADATA_CREATE_ENDPOINT = "/reference/api/v1/metadata-reference";
const METADATA_ENDPOINT = "/reference/api/v1/metadata-reference/search";
const METADATA_TECHNOLOGY_ENDPOINT = "/reference/api/v1/metadata-reference/technology";
const METADATA_TYPE_ENDPOINT = "/reference/api/v1/metadata-reference/type";
export const METADATA_PAGE_SIZE = 10;

export interface MetadataHttpClient {
  get(url: string, config: { params: Record<string, unknown> }): Promise<{ data: unknown }>;
  post(url: string, data: CreateMetadataInput): Promise<{ data: unknown }>;
  put(url: string, data: CreateMetadataInput): Promise<{ data: unknown }>;
  delete(url: string): Promise<{ data: unknown }>;
}

export interface MetadataApi {
  getCatalogPage(query: MetadataCatalogQuery, page: number): Promise<unknown>;
  getTechnologyOptions(): Promise<unknown>;
  getTypeOptions(): Promise<unknown>;
  createMetadata(input: CreateMetadataInput): Promise<unknown>;
  updateMetadata(id: string, input: CreateMetadataInput): Promise<unknown>;
  deleteMetadata(id: string): Promise<unknown>;
}

export function createMetadataApi(httpClient: MetadataHttpClient): MetadataApi {
  return {
    async getCatalogPage(query, page) {
      const response = await httpClient.get(METADATA_ENDPOINT, {
        params: {
          page,
          size: METADATA_PAGE_SIZE,
          ...(query.search ? { keyword: query.search } : {}),
          ...(query.type ? { type: query.type } : {}),
          ...(query.vendor ? { vendor: query.vendor } : {}),
        },
      });
      return response.data;
    },
    async getTechnologyOptions() {
      const response = await httpClient.get(METADATA_TECHNOLOGY_ENDPOINT, { params: {} });
      return response.data;
    },
    async getTypeOptions() {
      const response = await httpClient.get(METADATA_TYPE_ENDPOINT, { params: {} });
      return response.data;
    },
    async createMetadata(input) {
      const response = await httpClient.post(METADATA_CREATE_ENDPOINT, input);
      return response.data;
    },
    async updateMetadata(id, input) {
      const response = await httpClient.put(
        `${METADATA_CREATE_ENDPOINT}/${encodeURIComponent(id)}`,
        input
      );
      return response.data;
    },
    async deleteMetadata(id) {
      const response = await httpClient.delete(
        `${METADATA_CREATE_ENDPOINT}/${encodeURIComponent(id)}`
      );
      return response.data;
    },
  };
}
