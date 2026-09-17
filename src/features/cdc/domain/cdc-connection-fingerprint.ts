export type ConnectionFingerprintValue = string | number | boolean | null | undefined;
export type ConnectionFingerprintInput = Readonly<Record<string, ConnectionFingerprintValue>>;

export function createConnectionTestFingerprint(input: ConnectionFingerprintInput) {
  const canonicalInput = Object.keys(input)
    .sort()
    .map((key) => [key, encodeValue(input[key])]);
  const serialized = JSON.stringify(canonicalInput);

  return `cdc-${fnv1a64(serialized)}`;
}

function encodeValue(value: ConnectionFingerprintValue) {
  if (value === undefined) return ["undefined"];
  if (value === null) return ["null"];
  return [typeof value, String(value)];
}

function fnv1a64(value: string) {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= BigInt(value.charCodeAt(index));
    hash = (hash * prime) & mask;
  }

  return hash.toString(16).padStart(16, "0");
}
