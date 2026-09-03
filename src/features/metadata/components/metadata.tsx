import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { useMetadataBreadcrumbStore } from "@/store/metadata-breadcrumb-store";

import { useMetadataFetcher } from "../metadata.hooks";
import { DEFAULT_METADATA_QUERY_PARAMS } from "../metadata.query";
import { MetadataContent } from "./metadata-content";
import { metadataGroupsFromResponse, type MetadataRow } from "./metadata-data";

export function Metadata() {
  const navigate = useNavigate();
  const setMetadataBreadcrumb = useMetadataBreadcrumbStore((state) => state.setBreadcrumb);
  const [searchQuery, setSearchQuery] = useState("");
  const metadataQueryParams = useMemo(
    () => ({ ...DEFAULT_METADATA_QUERY_PARAMS, smartSearch: searchQuery.trim() }),
    [searchQuery]
  );
  const metadataQuery = useMetadataFetcher({ params: metadataQueryParams });
  const metadataGroups = metadataGroupsFromResponse(metadataQuery.data);

  const handleRowOpen = (row: MetadataRow) => {
    setMetadataBreadcrumb(row.id, row.metric);
    void navigate({
      to: "/metadata/$metadataId",
      params: { metadataId: row.id },
    });
  };

  return (
    <section aria-labelledby="metadata-page-title" className="min-h-full" id="metadata-page">
      <MetadataContent
        groups={metadataGroups}
        isLoading={metadataQuery.isLoading}
        onRowOpen={handleRowOpen}
        onSearchChange={setSearchQuery}
        searchQuery={searchQuery}
      />
    </section>
  );
}
