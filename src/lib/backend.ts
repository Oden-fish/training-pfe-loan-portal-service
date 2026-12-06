// バックエンドのサービスを呼ぶ(BFF)。接続先は環境変数で切り替える。
// 既定値は、ローカルの WireMock(compose.yaml)がバックエンドを模擬している URL。

export type HelloResponse = {
  service: string;
  message: string;
};

const DEFAULT_LOAN_APPLICATION_API_URL = "http://localhost:8089/loan-application";

export function loanApplicationApiUrl(): string {
  return process.env.LOAN_APPLICATION_API_URL ?? DEFAULT_LOAN_APPLICATION_API_URL;
}

/** loan-application-service の GET /hello を呼ぶ。接続できないときは null を返す。 */
export async function fetchApplicationHello(
  fetchFn: typeof fetch = fetch,
): Promise<HelloResponse | null> {
  try {
    const res = await fetchFn(`${loanApplicationApiUrl()}/hello`, { cache: "no-store" });
    if (!res.ok) {
      return null;
    }
    return (await res.json()) as HelloResponse;
  } catch {
    return null;
  }
}
