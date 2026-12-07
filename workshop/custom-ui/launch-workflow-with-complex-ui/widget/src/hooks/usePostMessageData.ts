import { useEffect, useMemo } from "react";
import { usePortPluginData } from "@port-labs/plugins-sdk/react";

// Only active when running `npm run dev` outside Port's iframe.
export const DEV_MOCK =
  process.env.NODE_ENV === "development" && window.parent === window;

export const usePostMessageData = () => {
  const sdk = usePortPluginData();
  const applyThemeCss = sdk.applyThemeCss;

  // Always apply: Port injects theme tokens on PLUGIN_DATA.
  useEffect(() => {
    applyThemeCss();
  }, [applyThemeCss]);

  return useMemo(
    () => ({
      portToken: DEV_MOCK ? "dev-mock-token" : (sdk.portToken as string | null),
      portApiBaseUrl: DEV_MOCK
        ? "https://api.example.invalid"
        : (sdk.portApiBaseUrl as string | null),
      user: DEV_MOCK
        ? { email: "developer@example.com" }
        : (sdk.user as { email?: string } | undefined),
    }),
    [sdk]
  );
};
