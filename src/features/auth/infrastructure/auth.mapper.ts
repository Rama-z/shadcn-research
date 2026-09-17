/** Memetakan dan menormalisasi respons API autentikasi menjadi model domain aplikasi. */
import type { AuthenticatedSession } from "../application/auth.gateway";
import type { AuthPrincipal } from "../domain/auth-principal";
import { AuthContractError } from "./auth-contract.error";
import { authPrincipalDtoSchema, loginSessionDtoSchema, type AuthPrincipalDto } from "./auth.dto";

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const normalizeFeatureKey = (value: string) =>
  value
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const featureKeyFromDto = (feature: AuthPrincipalDto["features"]) =>
  feature.flatMap((value) => {
    if (typeof value === "string") return [normalizeFeatureKey(value)];
    const candidate = value.featureKey ?? value.feature_key ?? value.key ?? value.name;
    return candidate ? [normalizeFeatureKey(candidate)] : [];
  });

function toPrincipal(dto: AuthPrincipalDto): AuthPrincipal {
  const fullname = dto.fullname ?? dto.fullName;
  return {
    username: dto.username,
    ...(fullname ? { fullname, fullName: fullname } : {}),
    ...(dto.email ? { email: dto.email } : {}),
    ...(dto.role ? { role: dto.role } : {}),
    ...(dto.loginMethod ? { loginMethod: dto.loginMethod } : {}),
    ...(dto.userConfig !== undefined ? { userConfig: dto.userConfig } : {}),
    ...(dto.id !== undefined ? { id: dto.id } : {}),
    ...(dto.organization !== undefined ? { organization: dto.organization } : {}),
    ...(dto.department !== undefined ? { department: dto.department } : {}),
    ...(dto.position !== undefined ? { position: dto.position } : {}),
    ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
    ...(dto.status !== undefined ? { status: dto.status } : {}),
    ...(dto.pictUrl !== undefined ? { pictUrl: dto.pictUrl } : {}),
    featureKeys: [
      ...new Set([
        ...(dto.featureKeys ?? []).map(normalizeFeatureKey),
        ...featureKeyFromDto(dto.features),
      ]),
    ].filter(Boolean),
  };
}

const unwrapOneDataEnvelope = (value: unknown): unknown =>
  isRecord(value) && "data" in value ? value.data : value;

export function toAuthenticatedSession(response: unknown): AuthenticatedSession {
  const result = loginSessionDtoSchema.safeParse(unwrapOneDataEnvelope(response));
  if (!result.success) {
    throw new AuthContractError("Login response is missing a valid credential or principal.");
  }

  const dto = result.data;
  const accessToken = dto.accessToken ?? dto.access_token ?? dto.token ?? dto.jwt;
  if (!accessToken) {
    throw new AuthContractError("Login response is missing a valid access token.");
  }

  const refreshToken = dto.refreshToken ?? dto.refresh_token;
  return {
    accessToken,
    ...(refreshToken ? { refreshToken } : {}),
    principal: toPrincipal(dto),
  };
}

export function toAuthPrincipal(response: unknown): AuthPrincipal {
  const result = authPrincipalDtoSchema.safeParse(unwrapOneDataEnvelope(response));
  if (!result.success) {
    throw new AuthContractError("Check-session response is missing a valid principal.");
  }
  return toPrincipal(result.data);
}
