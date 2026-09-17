import { axiosInstance } from "@/lib/axios";

import { createCdcConnectionTestCommands } from "./application/cdc-connection-test.commands";
import { createCdcConnectorCommandController } from "./application/cdc-connector-command.controller";
import { createCdcDatabaseDestinationCommands } from "./application/cdc-destination.commands";
import { createCdcKafkaCommands } from "./application/cdc-kafka.commands";
import { createCdcSslUploadCommand } from "./application/cdc-ssl-upload.command";
import { createCdcSourceCommands } from "./application/cdc-source.commands";
import { createCdcConnectionTestHttpGateway } from "./infrastructure/cdc-connection-test.http-gateway";
import { createCdcDatabaseDestinationHttpGateway } from "./infrastructure/cdc-destination.http-gateway";
import { createCdcKafkaHttpGateway } from "./infrastructure/cdc-kafka.http-gateway";
import { createCdcReadHttpGateway } from "./infrastructure/cdc-read.http-gateway";
import { createCdcRuntimeHttpGateway } from "./infrastructure/cdc-runtime.http-gateway";
import { createCdcSslUploadHttpGateway } from "./infrastructure/cdc-ssl-upload.http-gateway";
import { createCdcSourceHttpGateway } from "./infrastructure/cdc-source.http-gateway";

export const cdcReadGateway = createCdcReadHttpGateway(axiosInstance);
export const cdcConnectionTestGateway = createCdcConnectionTestHttpGateway(axiosInstance);
export const cdcConnectionTestCommands = createCdcConnectionTestCommands(cdcConnectionTestGateway);
export const cdcRuntimeGateway = createCdcRuntimeHttpGateway(axiosInstance);
export const cdcConnectorCommandController = createCdcConnectorCommandController(cdcRuntimeGateway);
export const cdcSslUploadGateway = createCdcSslUploadHttpGateway(axiosInstance);
export const cdcSslUploadCommand = createCdcSslUploadCommand(cdcSslUploadGateway);
export const cdcSourceGateway = createCdcSourceHttpGateway(axiosInstance);
export const cdcSourceCommands = createCdcSourceCommands(cdcSourceGateway);
export const cdcDatabaseDestinationGateway = createCdcDatabaseDestinationHttpGateway(axiosInstance);
export const cdcDatabaseDestinationCommands = createCdcDatabaseDestinationCommands(
  cdcDatabaseDestinationGateway
);
export const cdcKafkaGateway = createCdcKafkaHttpGateway(axiosInstance);
export const cdcKafkaCommands = createCdcKafkaCommands(cdcKafkaGateway);
