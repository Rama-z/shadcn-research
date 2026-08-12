import { cn } from "@/lib/utils";
import { CloudUpload, FileCheck2, Info, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent, KeyboardEvent } from "react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type { TCdcSslField } from "../cdc.types";

const SSL_FILE_EXTENSIONS = [".jks", ".p12", ".pfx", ".pem", ".crt", ".cer", ".key"] as const;
const SSL_FILE_ACCEPT = SSL_FILE_EXTENSIONS.join(",");
const MAX_SSL_FILE_SIZE_BYTES = 1024 * 1024;

export function SslFileUploadField({
  field,
  label,
  path,
  onUploadSslFile,
  isUploading = false,
  optional = false,
  tooltip = "Upload a certificate, key, or keystore file to the server used by Kafka Connect.",
}: {
  field: TCdcSslField;
  label: string;
  path: string;
  onUploadSslFile?: (file: File, field: TCdcSslField) => Promise<string | undefined>;
  isUploading?: boolean;
  optional?: boolean;
  tooltip?: string;
}) {
  const sslFileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingSslFile, setIsDraggingSslFile] = useState(false);
  const [uploadedSslFileName, setUploadedSslFileName] = useState("");
  const [sslUploadError, setSslUploadError] = useState("");
  const hasConfiguredSslPath = Boolean(path.trim());

  const handleSslFile = async (file: File) => {
    const validationError = getSslFileValidationError(file);
    if (validationError) {
      setSslUploadError(validationError);
      setUploadedSslFileName("");
      return;
    }

    if (!onUploadSslFile) {
      setSslUploadError("SSL file upload is unavailable");
      return;
    }

    setSslUploadError("");
    const uploadedPath = await onUploadSslFile(file, field);
    if (uploadedPath) {
      setUploadedSslFileName(file.name);
    } else {
      setSslUploadError("Unable to upload SSL file. Please try again.");
    }
  };

  const handleSslFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handleSslFile(file);
  };

  const handleSslFileDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingSslFile(false);
    if (!isUploading) {
      const file = event.dataTransfer.files[0];
      if (file) void handleSslFile(file);
    }
  };

  const handleSslFileKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.key === "Enter" || event.key === " ") && !isUploading) {
      event.preventDefault();
      sslFileInputRef.current?.click();
    }
  };

  return (
    <label className="block space-y-2">
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {label}
        {optional && <span className="text-muted-foreground ml-1 text-xs">(Optional)</span>}
        {tooltip && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground inline-flex"
                  aria-label={`More information about ${label}`}
                >
                  <Info className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="bg-general-background">{tooltip}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </span>
      <div
        role="button"
        tabIndex={isUploading ? -1 : 0}
        aria-label={label}
        aria-disabled={isUploading}
        onClick={() => {
          if (!isUploading) sslFileInputRef.current?.click();
        }}
        onKeyDown={handleSslFileKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) setIsDraggingSslFile(true);
        }}
        onDragLeave={() => setIsDraggingSslFile(false)}
        onDrop={handleSslFileDrop}
        className={cn(
          "border-border/80 flex min-h-40 flex-col items-center justify-center rounded-lg border-2 border-dashed px-5 py-6 text-center transition-colors",
          isDraggingSslFile
            ? "border-red-400 bg-red-50/70"
            : "bg-background hover:border-red-300 hover:bg-red-50/30",
          isUploading && "cursor-wait opacity-70"
        )}
      >
        <input
          ref={sslFileInputRef}
          type="file"
          className="sr-only"
          aria-label={`${label} upload input`}
          accept={SSL_FILE_ACCEPT}
          disabled={isUploading}
          onChange={handleSslFileInputChange}
        />
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-950 text-white shadow-sm">
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          ) : uploadedSslFileName || hasConfiguredSslPath ? (
            <FileCheck2 className="h-6 w-6" aria-hidden="true" />
          ) : (
            <CloudUpload className="h-6 w-6" aria-hidden="true" />
          )}
        </span>
        <p className="text-foreground text-sm font-semibold">
          {isUploading
            ? "Uploading SSL file..."
            : uploadedSslFileName ||
              (hasConfiguredSslPath ? "SSL path configured" : "Choose a file or drag and drop")}
        </p>
        <p className="text-muted-foreground mt-1 text-xs">
          {uploadedSslFileName
            ? "The uploaded server path is applied to the field below."
            : "Max. size up to 1MB"}
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-1.5">
          {SSL_FILE_EXTENSIONS.map((extension) => (
            <span
              key={extension}
              className="bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-[11px] font-medium"
            >
              {extension.slice(1)}
            </span>
          ))}
        </div>
      </div>
      {sslUploadError && (
        <p className="text-destructive text-xs font-medium" role="alert">
          {sslUploadError}
        </p>
      )}
    </label>
  );
}

function getSslFileValidationError(file: File) {
  if (file.size > MAX_SSL_FILE_SIZE_BYTES) {
    return "SSL file must be 1MB or smaller.";
  }

  const fileName = file.name.toLowerCase();
  if (!SSL_FILE_EXTENSIONS.some((extension) => fileName.endsWith(extension))) {
    return `Unsupported SSL file format. Use ${SSL_FILE_EXTENSIONS.join(", ")}.`;
  }

  return "";
}
