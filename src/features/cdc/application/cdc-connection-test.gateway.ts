export interface DatabaseConnectionTestCommand {
  readonly type: string;
  readonly host: string;
  readonly port: number;
  readonly databaseName: string;
  readonly username: string;
  readonly password: string;
  readonly ssl?: boolean;
  readonly sslMode?: string;
  readonly sslRootCert?: string;
  readonly sslCert?: string;
  readonly sslKey?: string;
}

export interface CdcConnectionTestGateway {
  testDatabase(command: DatabaseConnectionTestCommand): Promise<void>;
  testConfiguredKafkaService(): Promise<void>;
}
