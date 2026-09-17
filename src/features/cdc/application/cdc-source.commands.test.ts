import { describe, expect, it } from "vitest";

import { createCdcSourceCommands } from "./cdc-source.commands";
import type { CdcSourceGateway } from "./cdc-source.gateway";

function createGateway(): CdcSourceGateway & {
  savedNames: string[];
  availabilityNames: string[];
} {
  const savedNames: string[] = [];
  const availabilityNames: string[] = [];

  return {
    savedNames,
    availabilityNames,
    async loadDraft(name) {
      return { name, databaseType: "POSTGRESQL", settings: {} };
    },
    async checkAvailability({ name }) {
      availabilityNames.push(name);
      return true;
    },
    async save(command) {
      savedNames.push(command.name);
    },
  };
}

describe("CDC source commands", () => {
  it("normalizes caller-owned names before crossing the gateway seam", async () => {
    const gateway = createGateway();
    const commands = createCdcSourceCommands(gateway);

    await expect(commands.loadDraft(" orders-source ")).resolves.toMatchObject({
      name: "orders-source",
    });
    await expect(commands.checkAvailability({ kind: "slot", name: " orders_slot " })).resolves.toBe(
      true
    );
    await commands.save({
      mode: "create",
      name: " orders-source ",
      databaseType: "POSTGRESQL",
      settings: {},
    });

    expect(gateway.availabilityNames).toEqual(["orders_slot"]);
    expect(gateway.savedNames).toEqual(["orders-source"]);
  });

  it("rejects blank load, availability, and save names before transport", async () => {
    const commands = createCdcSourceCommands(createGateway());

    await expect(commands.loadDraft("  ")).rejects.toMatchObject({ kind: "validation" });
    await expect(
      commands.checkAvailability({ kind: "publication", name: "  " })
    ).rejects.toMatchObject({ kind: "validation" });
    await expect(
      commands.save({
        mode: "create",
        name: "  ",
        databaseType: "POSTGRESQL",
        settings: {},
      })
    ).rejects.toMatchObject({ kind: "validation" });
  });
});
