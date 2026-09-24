import { z } from "zod";

const metricSummaryDtoSchema = z.object({
  percentage: z.number().finite(),
  delta: z.number().finite(),
});

export const dashboardDailySummaryDtoSchema = z.object({
  data: z.object({
    completeness: metricSummaryDtoSchema,
    timeliness: metricSummaryDtoSchema,
    validity: metricSummaryDtoSchema,
  }),
});

export const dashboardPeriodicSummaryDtoSchema = z.object({
  data: z.object({
    labels: z.array(z.number().finite()),
    datasets: z.array(
      z.object({
        label: z.string(),
        value: z.array(z.number().finite()),
      })
    ),
  }),
});
