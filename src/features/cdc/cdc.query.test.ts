import { describe, expect, it, vi } from "vitest";

const {
  getCdcConnectorsMock,
  getCdcConnectorDetailsMock,
  getCdcConnectorConfigMock,
  getCdcConnectorStatusMock,
} = vi.hoisted(() => ({
  getCdcConnectorsMock: vi.fn(),
  getCdcConnectorDetailsMock: vi.fn(),
  getCdcConnectorConfigMock: vi.fn(),
  getCdcConnectorStatusMock: vi.fn(),
}));

vi.mock("./cdc.api", () => ({
  getCdcConnectors: getCdcConnectorsMock,
  getCdcConnectorDetails: getCdcConnectorDetailsMock,
  getCdcConnectorConfig: getCdcConnectorConfigMock,
  getCdcConnectorStatus: getCdcConnectorStatusMock,
}));

import {
  cdcConnectorConfigQueryOptions,
  cdcConnectorDetailsQueryOptions,
  cdcConnectorStatusQueryOptions,
  cdcConnectorsQueryOptions,
  cdcKeys,
} from "./cdc.query";

describe("CDC query options", () => {
  it("builds stable query keys", () => {
    const details = { connector: "source-1", connectUrl: "http://connect" };
    const config = { name: "source-1", connectUrl: "http://connect" };
    const status = { name: "source-1", connectUrl: "http://connect" };

    expect(cdcKeys.all).toEqual(["cdc"]);
    expect(cdcKeys.connectors()).toEqual(["cdc", "connectors"]);
    expect(cdcKeys.connectorDetails(details)).toEqual([
      "cdc",
      "connector-details",
      "source-1",
      "http://connect",
    ]);
    expect(cdcKeys.connectorDetailsAll()).toEqual(["cdc", "connector-details"]);
    expect(cdcKeys.connectorConfig(config)).toEqual([
      "cdc",
      "connector-config",
      "source-1",
      "http://connect",
    ]);
    expect(cdcKeys.connectorStatus(status)).toEqual([
      "cdc",
      "connector-status",
      "source-1",
      "http://connect",
    ]);
    expect(cdcKeys.connectorStatuses("source-1")).toEqual(["cdc", "connector-status", "source-1"]);
  });

  it("exposes the connector list query function", async () => {
    const options = cdcConnectorsQueryOptions();
    getCdcConnectorsMock.mockResolvedValue({ status: "success" });

    if (!options.queryFn) throw new Error("CDC connector query function is missing");
    await options.queryFn({} as Parameters<typeof options.queryFn>[0]);

    expect(options.queryKey).toEqual(["cdc", "connectors"]);
    expect(getCdcConnectorsMock).toHaveBeenCalledOnce();
  });

  it("passes connector details, config, and status params to their query functions", async () => {
    const detailsParams = { connector: "source-1", connectUrl: "" };
    const configParams = { name: "source-1", connectUrl: "" };
    const statusParams = { name: "source-1", connectUrl: "" };
    getCdcConnectorDetailsMock.mockResolvedValue({ success: true });
    getCdcConnectorConfigMock.mockResolvedValue({ name: "source-1", config: {} });
    getCdcConnectorStatusMock.mockResolvedValue({ success: true, data: {} });

    const detailOptions = cdcConnectorDetailsQueryOptions(detailsParams);
    const configOptions = cdcConnectorConfigQueryOptions(configParams);
    const statusOptions = cdcConnectorStatusQueryOptions(statusParams);

    if (!detailOptions.queryFn || !configOptions.queryFn || !statusOptions.queryFn) {
      throw new Error("One or more CDC query functions are missing");
    }

    await detailOptions.queryFn({} as Parameters<typeof detailOptions.queryFn>[0]);
    await configOptions.queryFn({} as Parameters<typeof configOptions.queryFn>[0]);
    await statusOptions.queryFn({} as Parameters<typeof statusOptions.queryFn>[0]);

    expect(getCdcConnectorDetailsMock).toHaveBeenCalledWith(detailsParams);
    expect(getCdcConnectorConfigMock).toHaveBeenCalledWith(configParams);
    expect(getCdcConnectorStatusMock).toHaveBeenCalledWith(statusParams);
    expect(configOptions.staleTime).toBe(0);
    expect(configOptions.refetchOnMount).toBe("always");
    expect(statusOptions.staleTime).toBe(0);
  });
});
