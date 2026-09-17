import { z } from "zod";

const optionalNullableString = z.string().nullable().optional();

export const connectorRelationshipDtoSchema = z.object({
  source: optionalNullableString,
  sourceType: optionalNullableString,
  source_type: optionalNullableString,
  sourceConnectorName: optionalNullableString,
  source_connector_name: optionalNullableString,
  connectorSourceName: optionalNullableString,
  destinationType: optionalNullableString,
  destination_type: optionalNullableString,
  destinationConnectorName: optionalNullableString,
  destination_connector_name: optionalNullableString,
  connectorDestinationName: optionalNullableString,
  connector_name_destination: optionalNullableString,
  topicKafka: optionalNullableString,
  topic_kafka: optionalNullableString,
  topic: optionalNullableString,
  status: optionalNullableString,
  connectorStatus: optionalNullableString,
  connector_status: optionalNullableString,
});

export const connectorRelationshipEnvelopeSchema = z.object({
  success: z.boolean(),
  data: z.array(connectorRelationshipDtoSchema).nullable().optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});

export const connectorLineageNodeDtoSchema = z.object({
  id: z.string().trim().min(1),
  label: z.string(),
  type: z.string(),
  layer: z.string(),
  status: z.string(),
  dbType: z.string(),
  ip: z.string().nullable(),
  databaseIncludeList: z.array(z.string()),
  schemaIncludeList: z.array(z.string()),
  tableIncludeList: z.array(z.string()),
  topics: z.array(z.string()),
});

export const connectorLineageEdgeDtoSchema = z.object({
  id: z.string().trim().min(1),
  source: z.string().trim().min(1),
  target: z.string().trim().min(1),
  label: z.string(),
});

export const connectorLineageEnvelopeSchema = z.object({
  success: z.boolean(),
  data: z
    .object({
      connectorName: z.string().trim().min(1),
      type: z.string(),
      status: z.string(),
      nodes: z.array(connectorLineageNodeDtoSchema),
      edges: z.array(connectorLineageEdgeDtoSchema),
    })
    .nullable()
    .optional(),
  error: z
    .object({ code: z.string().optional(), message: z.string().optional() })
    .nullable()
    .optional(),
  message: z.string().optional(),
});

export type ConnectorRelationshipDto = z.infer<typeof connectorRelationshipDtoSchema>;
export type ConnectorLineageDto = NonNullable<
  z.infer<typeof connectorLineageEnvelopeSchema>["data"]
>;
