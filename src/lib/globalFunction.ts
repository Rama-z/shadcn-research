export const dateUtilities = {
  toTimestamp: (date: Date) => date.getTime(),

  fromTimestamp: (ts: number) => new Date(String(ts).length === 10 ? ts * 1000 : ts),
};
