import { describe, expect, it } from "vitest";

import { createCdcDatabaseDestinationCommands } from "./cdc-destination.commands";
import type { CdcDatabaseDestinationGateway } from "./cdc-destination.gateway";

describe("CDC database destination commands", () => {
  it("normalizes the connector name before saving", async () => {
    const saved: string[] = [];
    const gateway: CdcDatabaseDestinationGateway = {
      async loadDraft() {
        return { kind: "kafka", name: "unused", settings: {}, retainedSecrets: {} };
      },
      async save(command) {
        saved.push(command.name);
      },
    };
    const commands = createCdcDatabaseDestinationCommands(gateway);

    await commands.save({
      mode: "create",
      name: " orders-sink ",
      databaseType: "POSTGRESQL",
      settings: {},
    });
    expect(saved).toEqual(["orders-sink"]);
  });

  it("rejects a blank connector name before transport", async () => {
    const commands = createCdcDatabaseDestinationCommands({
      loadDraft: async () => ({ kind: "kafka", name: "unused", settings: {}, retainedSecrets: {} }),
      save: async () => undefined,
    });

    await expect(
      commands.save({
        mode: "create",
        name: "  ",
        databaseType: "CLICKHOUSE",
        settings: {},
      })
    ).rejects.toMatchObject({ kind: "validation" });
  });

  it("normalizes the connector name before loading a draft", async () => {
    const loaded: string[] = [];
    const commands = createCdcDatabaseDestinationCommands({
      async loadDraft(name) {
        loaded.push(name);
        return { kind: "kafka", name, settings: {}, retainedSecrets: {} };
      },
      save: async () => undefined,
    });

    await commands.loadDraft(" orders-sink ");

    expect(loaded).toEqual(["orders-sink"]);
  });
});
