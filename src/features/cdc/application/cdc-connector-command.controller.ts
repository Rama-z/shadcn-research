import {
  isConnectorCommandAllowed,
  normalizeConnectorRuntimeState,
  type ConnectorCommand,
  type ConnectorRuntimeState,
} from "../domain/cdc-runtime";
import type { CdcConnectorCommandGateway, ConnectorTarget } from "./cdc-runtime.gateway";

export interface ConnectorCommandExecution {
  readonly action: ConnectorCommand;
  readonly rawState: string;
  readonly target: ConnectorTarget;
}

export class CdcConnectorCommandRejected extends Error {
  readonly action: ConnectorCommand;
  readonly state: ConnectorRuntimeState;

  constructor(action: ConnectorCommand, state: ConnectorRuntimeState, message: string) {
    super(message);
    this.name = "CdcConnectorCommandRejected";
    this.action = action;
    this.state = state;
  }
}

export function createCdcConnectorCommandController(gateway: CdcConnectorCommandGateway) {
  return {
    async execute(command: ConnectorCommandExecution) {
      const state = normalizeConnectorRuntimeState(command.rawState);
      if (!isConnectorCommandAllowed(command.rawState, command.action)) {
        throw new CdcConnectorCommandRejected(
          command.action,
          state,
          `Connector cannot ${command.action} while its runtime state is ${state}.`
        );
      }

      await gateway.execute({ action: command.action, target: command.target });
    },
  };
}

export type CdcConnectorCommandController = ReturnType<
  typeof createCdcConnectorCommandController
>;
