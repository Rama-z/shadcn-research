export type ConnectorRuntimeState =
  | "running"
  | "paused"
  | "failed"
  | "unassigned"
  | "unknown";

export type ConnectorTransitionCommand = "pause" | "resume" | "restart";
export type ConnectorCommand = ConnectorTransitionCommand | "delete";

export interface ConnectorActionPolicy {
  readonly state: ConnectorRuntimeState;
  readonly pause: boolean;
  readonly resume: boolean;
  readonly restart: boolean;
  readonly edit: boolean;
  readonly delete: boolean;
}

export interface ConnectorRuntimeTask {
  readonly id: string;
  readonly rawState: string;
  readonly state: ConnectorRuntimeState;
  readonly workerId: string | null;
  readonly version: string | null;
  readonly trace: string | null;
}

export interface ConnectorRuntimeStatus {
  readonly name: string;
  readonly rawState: string;
  readonly state: ConnectorRuntimeState;
  readonly workerId: string | null;
  readonly version: string | null;
  readonly trace: string | null;
  readonly type: string | null;
  readonly tasks: readonly ConnectorRuntimeTask[];
}

export function normalizeConnectorRuntimeState(rawState: string): ConnectorRuntimeState {
  const normalizedState = rawState.trim().toLowerCase();

  if (
    normalizedState === "running" ||
    normalizedState === "paused" ||
    normalizedState === "failed" ||
    normalizedState === "unassigned"
  ) {
    return normalizedState;
  }

  return "unknown";
}

export function getConnectorActionPolicy(rawState: string): ConnectorActionPolicy {
  const state = normalizeConnectorRuntimeState(rawState);

  return {
    state,
    pause: state === "running",
    resume: state === "paused",
    restart: state === "failed" || state === "unassigned",
    edit: true,
    delete: true,
  };
}

export function isConnectorCommandAllowed(rawState: string, command: ConnectorCommand) {
  return getConnectorActionPolicy(rawState)[command];
}
