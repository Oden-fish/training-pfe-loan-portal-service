// バックエンドのサービスを呼ぶ(BFF)。接続先は環境変数で切り替える。
// 既定値は、ローカルの WireMock(compose.yaml)がバックエンドを模擬している URL。

export type LastEvent = {
  id: string;
  message: string;
};

export type HelloResponse = {
  service: string;
  message: string;
  /** loan-status-service だけが返す。Kafka から最後に受け取ったイベント */
  lastEvent?: LastEvent | null;
};

const BACKENDS = {
  "loan-application-service": {
    env: "LOAN_APPLICATION_API_URL",
    defaultUrl: "http://localhost:8089/loan-application",
  },
  "loan-status-service": {
    env: "LOAN_STATUS_API_URL",
    defaultUrl: "http://localhost:8089/loan-status",
  },
  "loan-notification-service": {
    env: "LOAN_NOTIFICATION_API_URL",
    defaultUrl: "http://localhost:8089/loan-notification",
  },
} as const;

export type BackendName = keyof typeof BACKENDS;

export const backendNames = Object.keys(BACKENDS) as BackendName[];

// 応答しないバックエンドを待ち続けない。loan-application-service が Kafka への送信を待つ時間(12 秒)より長くする
const TIMEOUT_MS = 15_000;

export function backendUrl(name: BackendName): string {
  const { env, defaultUrl } = BACKENDS[name];
  return process.env[env] ?? defaultUrl;
}

/** バックエンドの GET /hello を呼ぶ。接続できないときは null を返す。 */
export async function fetchHello(
  name: BackendName,
  fetchFn: typeof fetch = fetch,
): Promise<HelloResponse | null> {
  try {
    const res = await fetchFn(`${backendUrl(name)}/hello`, {
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok ? ((await res.json()) as HelloResponse) : null;
  } catch {
    return null;
  }
}

/** loan-application-service に、Kafka へのイベントの送信を依頼する。成功したかどうかを返す。 */
export async function sendHelloEvent(
  message: string,
  fetchFn: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const res = await fetchFn(`${backendUrl("loan-application-service")}/hello/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}
