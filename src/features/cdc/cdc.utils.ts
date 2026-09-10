export function isKafkaBootstrapServersValid(value?: string) {
  if (!value?.trim()) return false;

  return value.split(",").every((broker) => {
    const match = broker.trim().match(/^(\[[^\]]+\]|[^,\s:]+):(\d+)$/);
    if (!match) return false;

    const port = Number(match[2]);
    return port >= 1 && port <= 65_535;
  });
}
