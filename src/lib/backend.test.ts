import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchApplicationHello } from "./backend";

// バックエンドの呼び出しは fetch を差し替えて確認する(本物のサービスや WireMock は使わない)
describe("fetchApplicationHello", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("環境変数の URL の /hello を呼び、応答を返す", async () => {
    vi.stubEnv("LOAN_APPLICATION_API_URL", "http://backend.test");
    const fetchFn = vi.fn<typeof fetch>(async () =>
      Response.json({ service: "loan-application-service", message: "Hello, World" }),
    );

    const result = await fetchApplicationHello(fetchFn);

    expect(fetchFn).toHaveBeenCalledWith("http://backend.test/hello", { cache: "no-store" });
    expect(result).toEqual({ service: "loan-application-service", message: "Hello, World" });
  });

  it("エラーの応答のときは null を返す", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response("error", { status: 500 }));

    expect(await fetchApplicationHello(fetchFn)).toBeNull();
  });

  it("接続できないときは null を返す", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError("fetch failed");
    });

    expect(await fetchApplicationHello(fetchFn)).toBeNull();
  });
});
