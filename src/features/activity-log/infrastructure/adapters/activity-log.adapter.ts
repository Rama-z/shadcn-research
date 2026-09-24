import type { ActivityLogPage } from "../../domain/repositories/activity-log.repository";
import type { ActivityLogResponseDto } from "../api/activity-log.dto";
import { ActivityLogContractError } from "./activity-log-contract.error";

export function toActivityLogPage(response: unknown): ActivityLogPage {
  assertActivityLogResponse(response);

  return {
    entries: response.data.content.map((entry) => ({
      id: entry.id,
      username: entry.username,
      activity: entry.activityLog,
      occurredAt: toDateOrNull(entry.activityDate),
    })),
    totalPages: response.data.totalPages,
    totalEntries: response.data.totalElements,
  };
}

function assertActivityLogResponse(value: unknown): asserts value is ActivityLogResponseDto {
  if (!isRecord(value) || !isRecord(value.data)) {
    throw new ActivityLogContractError("Activity Log response must contain a data object.");
  }

  const page = value.data;
  if (!Array.isArray(page.content)) {
    throw new ActivityLogContractError("Activity Log response data.content must be an array.");
  }
  if (!isFiniteNumber(page.totalPages) || !isFiniteNumber(page.totalElements)) {
    throw new ActivityLogContractError("Activity Log response pagination totals must be numbers.");
  }

  page.content.forEach((entry, index) => {
    if (
      !isRecord(entry) ||
      !isFiniteNumber(entry.id) ||
      typeof entry.username !== "string" ||
      typeof entry.activityLog !== "string"
    ) {
      throw new ActivityLogContractError(
        `Activity Log entry at index ${index} has malformed required fields.`
      );
    }
    if (
      entry.activityDate !== undefined &&
      entry.activityDate !== null &&
      typeof entry.activityDate !== "string"
    ) {
      throw new ActivityLogContractError(
        `Activity Log entry at index ${index} has a malformed activityDate.`
      );
    }
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function toDateOrNull(value: string | null | undefined): Date | null {
  if (!value) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}
