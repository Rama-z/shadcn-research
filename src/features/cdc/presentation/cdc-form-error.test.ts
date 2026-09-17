import { describe, expect, it } from "vitest";

import {
  DATABASE_DESTINATION_CONFIG_STEPS,
  getCdcCreationErrorDetails,
  KAFKA_DESTINATION_CONFIG_STEPS,
  SOURCE_CONFIG_STEPS,
} from "./cdc-form-error";

describe("CDC creation error details", () => {
  it("groups and formats invalid configuration issues by wizard step", () => {
    const error = new Error(
      [
        "Error calling downstream service: connector rejected the configuration",
        "Invalid value 0 for configuration database.port: Not a number of type INT",
        "Invalid value null for configuration database.password: Value must be non-null",
        "Invalid value x for configuration connector.class: Class could not be found.",
        "a line that is not a configuration issue",
      ].join("\n")
    );

    expect(getCdcCreationErrorDetails(error, "Could not create", SOURCE_CONFIG_STEPS)).toEqual({
      title: "Connector configuration is invalid",
      issues: [
        "Step 2 — Database Connection · database.port — must be a number",
        "Step 2 — Database Connection · database.password — is required",
        "Step 1 — Connector Identity · connector.class — must contain a valid class name",
      ],
    });
  });

  it("keeps an issue readable when the configuration key is not mapped", () => {
    const error = new Error("Invalid value abc for configuration unknown.key: unsupported value");

    expect(getCdcCreationErrorDetails(error, "Could not create", SOURCE_CONFIG_STEPS)).toEqual({
      title: "Connector configuration is invalid",
      issues: ["unknown.key — unsupported value"],
    });
  });

  it("uses the fallback title and strips downstream-service prefixes for generic errors", () => {
    expect(
      getCdcCreationErrorDetails(
        new Error("Error calling downstream service: The connector already exists"),
        "Failed to create source connector"
      )
    ).toEqual({
      title: "Failed to create source connector",
      issues: ["The connector already exists"],
    });
  });

  it("uses the fallback message for non-Error values", () => {
    expect(
      getCdcCreationErrorDetails("request failed", "Failed to create destination connector")
    ).toEqual({
      title: "Failed to create destination connector",
      issues: ["Failed to create destination connector"],
    });
  });

  it("supports the destination-specific step maps", () => {
    const databaseError = new Error(
      "Invalid value x for configuration topic2TableMap: Value is not valid"
    );
    const kafkaError = new Error(
      "Invalid value x for configuration value.converter: Class could not be found."
    );

    expect(
      getCdcCreationErrorDetails(databaseError, "Sink failed", DATABASE_DESTINATION_CONFIG_STEPS)
    ).toEqual({
      title: "Connector configuration is invalid",
      issues: ["Step 3 — Target Table & Write Behaviour · topic2TableMap — Value is not valid"],
    });
    expect(
      getCdcCreationErrorDetails(kafkaError, "Kafka failed", KAFKA_DESTINATION_CONFIG_STEPS)
    ).toEqual({
      title: "Connector configuration is invalid",
      issues: [
        "Step 3 — Output Format & Transform · value.converter — must contain a valid class name",
      ],
    });
  });
});
