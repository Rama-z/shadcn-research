import { useNavigate } from "@tanstack/react-router";

import { MetadataContent } from "./metadata-content";
import type { MetadataRow } from "./metadata-data";

export function Metadata() {
  const navigate = useNavigate();

  const handleRowOpen = (row: MetadataRow) => {
    void navigate({
      to: "/metadata/$metadataId",
      params: { metadataId: row.id },
    });
  };

  return (
    <section aria-labelledby="metadata-page-title" className="min-h-full" id="metadata-page">
      <MetadataContent onRowOpen={handleRowOpen} />
    </section>
  );
}
