type RuntimeConfig = {
  VITE_API_URL?: string;
  VITE_CDC_CONNECT_URL?: string;
  VITE_APP_ENV?: string;
};

declare global {
  interface Window {
    __APP_CONFIG__?: RuntimeConfig;
  }
}

const runtimeConfig = () => (typeof window === "undefined" ? undefined : window.__APP_CONFIG__);

export const getApiUrl = () => runtimeConfig()?.VITE_API_URL || import.meta.env.VITE_API_URL || "";

export const getCdcConnectUrl = () =>
  runtimeConfig()?.VITE_CDC_CONNECT_URL || import.meta.env.VITE_CDC_CONNECT_URL || "";

export const getAppEnv = () => runtimeConfig()?.VITE_APP_ENV || import.meta.env.VITE_APP_ENV || "";
