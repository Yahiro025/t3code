import type { DesktopBridge } from "@t3tools/contracts";

let cachedDesktopBearerToken: string | null = null;
let inFlightTokenRequest: {
  readonly generation: number;
  readonly rejectedToken: string | undefined;
  readonly promise: Promise<string>;
} | null = null;
let nextRequestGeneration = 0;

function fetchDesktopPrimaryBearerToken(
  bridge: DesktopBridge,
  rejectedToken?: string,
): Promise<string> {
  const generation = ++nextRequestGeneration;
  const request =
    rejectedToken === undefined
      ? bridge.getLocalEnvironmentBearerToken()
      : bridge.getLocalEnvironmentBearerToken({ rejectedToken });
  const promise = request.then(
    (token) => {
      if (inFlightTokenRequest?.generation === generation) {
        inFlightTokenRequest = null;
        cachedDesktopBearerToken = token;
      }
      return token;
    },
    (error) => {
      if (inFlightTokenRequest?.generation === generation) {
        inFlightTokenRequest = null;
      }
      throw error;
    },
  );
  inFlightTokenRequest = { generation, rejectedToken, promise };
  return promise;
}

export function readDesktopPrimaryBearerToken(): Promise<string | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }
  const bridge = window.desktopBridge;
  if (!bridge) {
    return Promise.resolve(null);
  }
  if (cachedDesktopBearerToken !== null) {
    return Promise.resolve(cachedDesktopBearerToken);
  }
  if (inFlightTokenRequest !== null) {
    return inFlightTokenRequest.promise;
  }
  return fetchDesktopPrimaryBearerToken(bridge);
}

export function refreshDesktopPrimaryBearerToken(rejectedToken: string): Promise<string | null> {
  if (typeof window === "undefined") {
    return Promise.resolve(null);
  }
  const bridge = window.desktopBridge;
  if (!bridge) {
    return Promise.resolve(null);
  }
  if (cachedDesktopBearerToken !== null && cachedDesktopBearerToken !== rejectedToken) {
    return Promise.resolve(cachedDesktopBearerToken);
  }
  if (inFlightTokenRequest !== null && inFlightTokenRequest.rejectedToken === rejectedToken) {
    return inFlightTokenRequest.promise;
  }
  if (cachedDesktopBearerToken === rejectedToken) {
    cachedDesktopBearerToken = null;
  }
  return fetchDesktopPrimaryBearerToken(bridge, rejectedToken);
}

export function __resetDesktopPrimaryAuthForTests(): void {
  cachedDesktopBearerToken = null;
  inFlightTokenRequest = null;
  nextRequestGeneration = 0;
}
