import { getCdcSourceConnectorClass, getCdcSourceDatabaseType } from "../domain/cdc-source";
import type { CdcSourceDraft, CdcSourceSaveCommand } from "../domain/cdc-source";

interface CdcSourceConfigData {
  readonly name?: string;
  readonly config: Readonly<Record<string, string>>;
}

export function mapCdcSourceDraft(
  requestedName: string,
  data: CdcSourceConfigData
): CdcSourceDraft {
  const settings = { ...data.config };
  const retainedPassword = settings["database.password"];
  delete settings.name;
  delete settings["database.password"];

  const databaseType = getCdcSourceDatabaseType(settings["connector.class"]);
  if (databaseType === "POSTGRESQL" && !settings["publication.autocreate.mode"]) {
    settings["publication.autocreate.mode"] = "filtered";
  }

  return {
    name: data.name?.trim() || requestedName.trim(),
    databaseType,
    settings,
    ...(retainedPassword ? { retainedPassword } : {}),
  };
}

export function mapCdcSourceSaveRequest(command: CdcSourceSaveCommand) {
  const config: Record<string, string> = {
    "connector.class": getCdcSourceConnectorClass(command.databaseType),
    ...command.settings,
  };
  delete config.name;
  delete config["topic.prefix"];

  if (command.databaseType === "POSTGRESQL") {
    config["publication.autocreate.mode"] = config["publication.autocreate.mode"] || "filtered";
    const sslMode = config["database.sslmode"] || "disable";
    config["database.sslmode"] = sslMode;

    for (const key of ["database.sslrootcert", "database.sslcert", "database.sslkey"]) {
      if (sslMode === "disable" || !config[key]?.trim()) delete config[key];
    }
  }

  if (command.mode === "update" && !config["database.password"]?.trim()) {
    if (command.retainedPassword) config["database.password"] = command.retainedPassword;
    else delete config["database.password"];
  }

  return { name: command.name.trim(), config };
}
