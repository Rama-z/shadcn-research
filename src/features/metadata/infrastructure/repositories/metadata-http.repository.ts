import axios from "axios";

import { MetadataFailure } from "../../application/errors/metadata.failure";
import type {
  CreateMetadataInput,
  MetadataCatalogQuery,
  MetadataRepository,
} from "../../domain/repositories/metadata.repository";
import {
  toMetadataGroups,
  toMetadataOptionValues,
  toMetadataPage,
} from "../adapters/metadata.adapter";
import type { MetadataApi } from "../api/metadata.api";

export class MetadataHttpRepository implements MetadataRepository {
  constructor(private readonly api: MetadataApi) {}

  async listCatalog(query: MetadataCatalogQuery) {
    try {
      const firstPage = toMetadataPage(await this.api.getCatalogPage(query, 0));
      const remainingPages = await Promise.all(
        Array.from({ length: Math.max(0, firstPage.totalPages - 1) }, async (_, index) =>
          toMetadataPage(await this.api.getCatalogPage(query, index + 1))
        )
      );

      return toMetadataGroups([
        ...firstPage.content,
        ...remainingPages.flatMap((page) => page.content),
      ]);
    } catch (error) {
      throw toMetadataFailure(error);
    }
  }

  async getFormOptions() {
    try {
      const [technologyResponse, typeResponse] = await Promise.all([
        this.api.getTechnologyOptions(),
        this.api.getTypeOptions(),
      ]);

      return {
        technologies: toMetadataOptionValues(technologyResponse, ["technology"]),
        types: toMetadataOptionValues(typeResponse, ["type"]),
      };
    } catch (error) {
      throw toMetadataFailure(error);
    }
  }

  async createMetadata(input: CreateMetadataInput) {
    try {
      await this.api.createMetadata(input);
    } catch (error) {
      throw toMetadataFailure(error);
    }
  }

  async updateMetadata(id: string, input: CreateMetadataInput) {
    try {
      await this.api.updateMetadata(id, input);
    } catch (error) {
      throw toMetadataFailure(error);
    }
  }

  async deleteMetadata(id: string) {
    try {
      await this.api.deleteMetadata(id);
    } catch (error) {
      throw toMetadataFailure(error);
    }
  }
}

function toMetadataFailure(error: unknown): MetadataFailure {
  if (error instanceof MetadataFailure) return error;

  const backendMessage = readBackendErrorMessage(error);
  if (axios.isAxiosError(error) && error.response?.status === 403) {
    return new MetadataFailure("forbidden", backendMessage ?? "Metadata request was forbidden.", {
      cause: error,
    });
  }

  return new MetadataFailure("transient", backendMessage ?? "Metadata request failed.", {
    cause: error,
  });
}

function readBackendErrorMessage(error: unknown): string | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined;
  }

  const responseData = error.response?.data;
  if (!isRecord(responseData)) {
    return undefined;
  }

  const errorData = responseData.error;
  if (isRecord(errorData)) {
    return readText(errorData.message) ?? readText(responseData.message);
  }

  return readText(errorData) ?? readText(responseData.message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readText(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }

  const text = value.trim();
  return text.length > 0 ? text : undefined;
}
