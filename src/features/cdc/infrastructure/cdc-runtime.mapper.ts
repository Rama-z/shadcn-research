import { CdcRuntimeFailure } from "../application/cdc-runtime.failure";
import type { ConnectorRuntimeStatus } from "../domain/cdc-runtime";
import { normalizeConnectorRuntimeState } from "../domain/cdc-runtime";
import {
  connectorCommandEnvelopeSchema,
  connectorRuntimeStatusEnvelopeSchema,
} from "./cdc-runtime.dto";

export function toConnectorRuntimeStatus(payload: unknown): ConnectorRuntimeStatus {
  const result = connectorRuntimeStatusEnvelopeSchema.safeParse(payload);
  if (!result.success) throw contractFailure(result.error);
  if (!result.data.success || !result.data.data) {
    throw new CdcRuntimeFailure("not-found", "CDC connector runtime status was not found.");
  }

  const { connector, tasks } = result.data.data;

  return {
    name: result.data.data.name,
    rawState: connector.state,
    state: normalizeConnectorRuntimeState(connector.state),
    workerId: connector.worker_id ?? null,
    version: connector.version ?? null,
    trace: connector.trace ?? null,
    type: result.data.data.type ?? null,
    tasks: tasks.map((task) => ({
      id: String(task.id),
      rawState: task.state,
      state: normalizeConnectorRuntimeState(task.state),
      workerId: task.worker_id ?? null,
      version: task.version ?? null,
      trace: task.trace ?? null,
    })),
  };
}

export function assertSuccessfulConnectorCommand(payload: unknown) {
  const result = connectorCommandEnvelopeSchema.safeParse(payload);
  if (!result.success) throw contractFailure(result.error);
  if (result.data.success === false) {
    throw new CdcRuntimeFailure("transient", "CDC connector command failed.");
  }
}

function contractFailure(cause: unknown) {
  return new CdcRuntimeFailure(
    "contract",
    "CDC runtime response did not match the expected contract.",
    { cause }
  );
}
