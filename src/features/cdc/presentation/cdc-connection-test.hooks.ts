import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import type { DatabaseConnectionTestInput } from "../application/cdc-connection-test.commands";
import { cdcConnectionTestCommands } from "../composition";
import {
  createConnectionTestFingerprint,
  type ConnectionFingerprintInput,
} from "../domain/cdc-connection-fingerprint";

export type ConnectionTestStatus = "idle" | "testing" | "connected" | "failed";

interface ConnectionTestControllerOptions {
  readonly fingerprintInput: ConnectionFingerprintInput;
  readonly execute: () => Promise<void>;
  readonly successMessage: string;
  readonly failureMessage: string;
}

export function useConnectionTestController({
  fingerprintInput,
  execute,
  successMessage,
  failureMessage,
}: ConnectionTestControllerOptions) {
  const fingerprint = createConnectionTestFingerprint(fingerprintInput);
  const currentFingerprint = useRef(fingerprint);
  const [result, setResult] = useState<{
    fingerprint: string;
    status: Exclude<ConnectionTestStatus, "idle">;
  } | null>(null);

  useLayoutEffect(() => {
    currentFingerprint.current = fingerprint;
  }, [fingerprint]);

  const status: ConnectionTestStatus =
    result?.fingerprint === fingerprint ? result.status : "idle";

  const run = async () => {
    const testedFingerprint = fingerprint;
    setResult({ fingerprint: testedFingerprint, status: "testing" });

    try {
      await execute();
      if (currentFingerprint.current !== testedFingerprint) return false;

      setResult({ fingerprint: testedFingerprint, status: "connected" });
      toast.success(successMessage);
      return true;
    } catch (error) {
      if (currentFingerprint.current !== testedFingerprint) return false;

      setResult({ fingerprint: testedFingerprint, status: "failed" });
      toast.error(error instanceof Error ? error.message : failureMessage);
      return false;
    }
  };

  return { status, run };
}

export function useDatabaseConnectionTest(input: DatabaseConnectionTestInput) {
  const fingerprintInput = useMemo<ConnectionFingerprintInput>(
    () => ({
      databaseType: input.databaseType,
      host: input.host,
      port: input.port,
      databaseName: input.databaseName,
      username: input.username,
      password: input.password,
      ssl: input.ssl,
      sslMode: input.sslMode,
      sslRootCert: input.sslRootCert,
      sslCert: input.sslCert,
      sslKey: input.sslKey,
    }),
    [input]
  );

  return useConnectionTestController({
    fingerprintInput,
    execute: () => cdcConnectionTestCommands.testDatabase(input),
    successMessage: "Database connection test succeeded",
    failureMessage: "Database connection test failed",
  });
}

export function useConfiguredKafkaServiceTest(
  kafkaSecurityFingerprint: ConnectionFingerprintInput
) {
  return useConnectionTestController({
    fingerprintInput: kafkaSecurityFingerprint,
    execute: () => cdcConnectionTestCommands.testConfiguredKafkaService(),
    successMessage: "Configured Kafka service connection test succeeded",
    failureMessage: "Configured Kafka service connection test failed",
  });
}
