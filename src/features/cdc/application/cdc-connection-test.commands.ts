import type {
  CdcConnectionTestGateway,
  DatabaseConnectionTestCommand,
} from "./cdc-connection-test.gateway";

export type CdcConnectionTestFailureKind =
  | "validation"
  | "rejected"
  | "forbidden"
  | "transient"
  | "contract";

export class CdcConnectionTestFailure extends Error {
  readonly kind: CdcConnectionTestFailureKind;

  constructor(kind: CdcConnectionTestFailureKind, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "CdcConnectionTestFailure";
    this.kind = kind;
  }
}

export interface DatabaseConnectionTestInput {
  readonly databaseType: string;
  readonly host: string;
  readonly port: string;
  readonly databaseName: string;
  readonly username: string;
  readonly password: string;
  readonly ssl?: boolean;
  readonly sslMode?: string;
  readonly sslRootCert?: string;
  readonly sslCert?: string;
  readonly sslKey?: string;
}

export function createCdcConnectionTestCommands(gateway: CdcConnectionTestGateway) {
  return {
    async testDatabase(input: DatabaseConnectionTestInput) {
      await gateway.testDatabase(toDatabaseConnectionTestCommand(input));
    },
    async testConfiguredKafkaService() {
      await gateway.testConfiguredKafkaService();
    },
  };
}

function toDatabaseConnectionTestCommand(
  input: DatabaseConnectionTestInput
): DatabaseConnectionTestCommand {
  const portText = input.port.trim();
  const port = Number(portText);

  if (!portText || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new CdcConnectionTestFailure(
      "validation",
      "Database port must be between 1 and 65535."
    );
  }

  return {
    type: input.databaseType.trim(),
    host: input.host.trim(),
    port,
    databaseName: input.databaseName.trim(),
    username: input.username.trim(),
    password: input.password,
    ...(input.ssl === undefined ? {} : { ssl: input.ssl }),
    ...(input.ssl
      ? {
          ...(input.sslMode ? { sslMode: input.sslMode.trim() } : {}),
          ...(input.sslRootCert ? { sslRootCert: input.sslRootCert.trim() } : {}),
          ...(input.sslCert ? { sslCert: input.sslCert.trim() } : {}),
          ...(input.sslKey ? { sslKey: input.sslKey.trim() } : {}),
        }
      : {}),
  };
}
