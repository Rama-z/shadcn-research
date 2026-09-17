import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { cdcReadQueries } from "./cdc-read.queries";

export function useCdcDestinationSourceContext(sourceName: string, loadDetails: boolean) {
  const { data: relationships } = useQuery(cdcReadQueries.relationships());
  const { data: lineage, isLoading } = useQuery({
    ...cdcReadQueries.lineage({ connector: sourceName, connectUrl: "" }),
    enabled: loadDetails && Boolean(sourceName.trim()),
  });

  const sourceOptions = useMemo(() => {
    const seen = new Set<string>();
    return (relationships ?? []).flatMap((relationship) => {
      const name = relationship.source?.name.trim();
      if (!name || seen.has(name)) return [];
      seen.add(name);
      return [{ value: name, label: name }];
    });
  }, [relationships]);

  const sourceNode = useMemo(() => {
    const nodes = lineage?.nodes ?? [];
    return (
      nodes.find((node) => node.id === sourceName) ??
      nodes.find((node) => node.kind === "source")
    );
  }, [lineage?.nodes, sourceName]);

  return {
    sourceOptions,
    sourceNode,
    sourceTopics: sourceNode?.topics ?? [],
    sourceTables: sourceNode?.tableIncludeList ?? [],
    isLoadingSourceDetails: isLoading,
  };
}
