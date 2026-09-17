export type TCdcAvailabilityStatus = "idle" | "checking" | "available" | "unavailable" | "error";

export type { CdcSourceDatabaseType as SourceDatabaseType } from "../domain/cdc-source";

export type SourceStepKey = "identity" | "connection" | "scope" | "capture";

export type SourceStep = {
  key: SourceStepKey;
  label: string;
};

export type SourceField = {
  key: string;
  label: string;
  placeholder: string;
  type?: "text" | "number" | "password";
};

export type SourceDatabaseProfile = {
  label: string;
  icon: string;
  iconColor: string;
  steps: SourceStep[];
  connectionFields: SourceField[];
  scopeFields: SourceField[];
  captureFields: SourceField[];
};

export type DatabaseAwareSourceModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editConnectorName?: string;
};

export type { CdcDatabaseDestinationType as DestinationDatabaseType } from "../domain/cdc-destination";

export type DestinationStepKey = "identity" | "connection" | "write" | "inherited";

export type DestinationStep = {
  key: DestinationStepKey;
  label: string;
};

export type DestinationProfile = {
  label: string;
  icon: string;
  iconColor: string;
  steps: DestinationStep[];
};

export type DatabaseAwareDestinationModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editConnectorName?: string;
  editSourceName?: string;
};

export type {
  CdcSslField as TCdcSslField,
  CdcSslUploadTarget as TCdcSslUploadTarget,
} from "../domain/cdc-ssl-upload";
