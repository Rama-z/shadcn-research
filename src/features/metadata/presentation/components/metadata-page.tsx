import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";

import { useDynamicBreadcrumbStore } from "@/shared/presentation/dynamic-breadcrumb-store";
import { Button } from "@/components/ui/button";

import { useMetadataCatalog } from "../../composition";
import type { MetadataRow } from "../../domain/entities/metadata-catalog";
import { MetadataContent } from "./metadata-content";

export default function MetadataPage() {
  const navigate = useNavigate();
  const setDynamicBreadcrumb = useDynamicBreadcrumbStore((state) => state.set);
  const [searchQuery, setSearchQuery] = useState("");
  const metadataQuery = useMetadataCatalog(searchQuery);
  const metadataGroups = metadataQuery.data ?? [];

  const handleRowOpen = (row: MetadataRow) => {
    setDynamicBreadcrumb(`/metadata/${encodeURIComponent(row.id)}`, row.metric);
    void navigate({
      to: "/metadata/$metadataId",
      params: { metadataId: row.id },
    });
  };

  return (
    <section aria-labelledby="metadata-page-title" className="min-h-full" id="metadata-page">
      {metadataQuery.error ? (
        <div
          className="border-destructive/40 bg-destructive/5 flex items-center justify-between gap-4 rounded-md border p-4"
          role="alert"
        >
          <p className="text-sm">Metadata catalogue could not be loaded.</p>
          <Button type="button" variant="outline" onClick={() => void metadataQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <MetadataContent
          groups={metadataGroups}
          isLoading={metadataQuery.isLoading}
          onRowOpen={handleRowOpen}
          onSearchChange={setSearchQuery}
          searchQuery={searchQuery}
        />
      )}
    </section>
  );
}
