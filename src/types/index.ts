export interface AuthUser {
  username: string;
  fullname: string;
  role: string;
  accessToken: string;
  refreshToken: string;
  token: string;
  features: string[];
}

export * from "./responseModelTypes";
