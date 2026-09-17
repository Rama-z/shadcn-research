import { cn } from "@/lib/utils";
import { CloudUpload, FileCheck2, Info, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, KeyboardEvent } from "react";

import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { CDC_SSL_FILE_EXTENSIONS, validateCdcSslUpload } from "../domain/cdc-ssl-upload";
import type { CdcSslField, CdcSslUploadTarget } from "../domain/cdc-ssl-upload";

const SSL_FILE_ACCEPT = CDC_SSL_FILE_EXTENSIONS.join(",");

export type SslFileUploadHandler = (
  file: File,
  field: CdcSslField,
  signal?: AbortSignal
) => Promise<string | undefined>;

export function SslFileUploadField({
  field,
  label,
  path,
  target,
  onUploadSslFile,
  isUploading = false,
  optional = false,
  tooltip = "Upload a certificate, key, or keystore file to the server used by Kafka Connect.",
}: {
  field: CdcSslField;
  label: string;
  path: string;
  target: CdcSslUploadTarget;
  onUploadSslFile?: SslFileUploadHandler;
  isUploading?: boolean;
  optional?: boolean;
  tooltip?: string;
}) {
  const sslFileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingSslFile, setIsDraggingSslFile] = useState(false);
  const [uploadedSslFileName, setUploadedSslFileName] = useState("");
  const [sslUploadError, setSslUploadError] = useState("");
  const [isLocallyUploading, setIsLocallyUploading] = useState(false);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const hasConfiguredSslPath = Boolean(path.trim());
  const uploadPending = isUploading || isLocallyUploading;

  useEffect(() => () => uploadControllerRef.current?.abort(), []);

  const handleSslFile = async (file: File) => {
    const validation = validateCdcSslUpload({
      fileName: file.name,
      fileSize: file.size,
      target,
    });
    if (!validation.valid) {
      setSslUploadError(validation.message);
      setUploadedSslFileName("");
      return;
    }

    if (!onUploadSslFile) {
      setSslUploadError("SSL file upload is unavailable");
      return;
    }

    setSslUploadError("");
    uploadControllerRef.current?.abort();
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    setIsLocallyUploading(true);

    try {
      const uploadedPath = await onUploadSslFile(file, field, controller.signal);
      if (controller.signal.aborted) return;

      if (uploadedPath) {
        setUploadedSslFileName(file.name);
      } else {
        setSslUploadError("Unable to upload SSL file. Please try again.");
      }
    } catch {
      if (!controller.signal.aborted) {
        setSslUploadError("Unable to upload SSL file. Please try again.");
      }
    } finally {
      if (uploadControllerRef.current === controller) {
        uploadControllerRef.current = null;
        if (!controller.signal.aborted) setIsLocallyUploading(false);
      }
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
    if (!uploadPending) {
      const file = event.dataTransfer.files[0];
      if (file) void handleSslFile(file);
    }
  };

  const handleSslFileKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.key === "Enter" || event.key === " ") && !uploadPending) {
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
        tabIndex={uploadPending ? -1 : 0}
        aria-label={label}
        aria-disabled={uploadPending}
        onClick={() => {
          if (!uploadPending) sslFileInputRef.current?.click();
        }}
        onKeyDown={handleSslFileKeyDown}
        onDragOver={(event) => {
          event.preventDefault();
          if (!uploadPending) setIsDraggingSslFile(true);
        }}
        onDragLeave={() => setIsDraggingSslFile(false)}
        onDrop={handleSslFileDrop}
        className={cn(
          "border-border/80 flex min-h-40 flex-col items-center justify-center rounded-lg border-2 border-dashed px-5 py-6 text-center transition-colors",
          isDraggingSslFile
            ? "border-red-400 bg-red-50/70"
            : "bg-background hover:border-red-300 hover:bg-red-50/30",
          uploadPending && "cursor-wait opacity-70"
        )}
      >
        <input
          ref={sslFileInputRef}
          type="file"
          className="sr-only"
          aria-label={`${label} upload input`}
          accept={SSL_FILE_ACCEPT}
          disabled={uploadPending}
          onChange={handleSslFileInputChange}
        />
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-950 text-white shadow-sm">
          {uploadPending ? (
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
          ) : uploadedSslFileName || hasConfiguredSslPath ? (
            <FileCheck2 className="h-6 w-6" aria-hidden="true" />
          ) : (
            <CloudUpload className="h-6 w-6" aria-hidden="true" />
          )}
        </span>
        <p className="text-foreground text-sm font-semibold">
          {uploadPending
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
          {CDC_SSL_FILE_EXTENSIONS.map((extension) => (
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
