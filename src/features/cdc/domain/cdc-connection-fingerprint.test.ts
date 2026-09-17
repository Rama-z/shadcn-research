import { describe, expect, it } from "vitest";

import { createConnectionTestFingerprint } from "./cdc-connection-fingerprint";

describe("CDC connection test fingerprint", () => {
  const input = {
    databaseType: "POSTGRESQL",
    host: "db.internal",
    port: "5432",
    databaseName: "orders",
    username: "admin-user",
    password: "secret-value",
    ssl: true,
    sslMode: "verify-full",
    sslRootCert: "/ssl/root.crt",
    sslCert: "/ssl/client.crt",
    sslKey: "/ssl/client.key",
  };

  it("is deterministic regardless of field insertion order", () => {
    const reversedInput = Object.fromEntries(Object.entries(input).reverse());

    expect(createConnectionTestFingerprint(input)).toBe(
      createConnectionTestFingerprint(reversedInput)
    );
  });

  it.each(Object.keys(input))("changes when %s changes", (field) => {
    expect(
      createConnectionTestFingerprint({ ...input, [field]: `${String(input[field as keyof typeof input])}-changed` })
    ).not.toBe(createConnectionTestFingerprint(input));
  });

  it("does not expose credential values", () => {
    const fingerprint = createConnectionTestFingerprint(input);

    expect(fingerprint).not.toContain(input.password);
    expect(fingerprint).not.toContain(input.username);
  });
});
