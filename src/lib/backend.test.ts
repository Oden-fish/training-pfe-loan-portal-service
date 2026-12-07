import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchHello, sendHelloEvent } from "./backend";

// バックエンドの呼び出しは fetch を差し替えて確認する(本物のサービスや WireMock は使わない)
afterEach(() => {
  vi.unstubAllEnvs();
});

const failingFetch = vi.fn<typeof fetch>(async () => {
  throw new TypeError("fetch failed");
});

describe("fetchHello", () => {
  it.each([
    ["loan-application-service", "LOAN_APPLICATION_API_URL"],
    ["loan-status-service", "LOAN_STATUS_API_URL"],
    ["loan-notification-service", "LOAN_NOTIFICATION_API_URL"],
  ] as const)("%s は環境変数 %s の URL の /hello を呼ぶ", async (name, env) => {
    vi.stubEnv(env, "http://backend.test");
    const body = { service: name, message: "Hello, World" };
    const fetchFn = vi.fn<typeof fetch>(async () => Response.json(body));

    expect(await fetchHello(name, fetchFn)).toEqual(body);
    expect(fetchFn.mock.calls[0][0]).toBe("http://backend.test/hello");
  });

  it("エラーの応答のときは null を返す", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response("error", { status: 500 }));

    expect(await fetchHello("loan-status-service", fetchFn)).toBeNull();
  });

  it("接続できないときは null を返す", async () => {
    expect(await fetchHello("loan-status-service", failingFetch)).toBeNull();
  });
});

describe("sendHelloEvent", () => {
  it("loan-application-service の /hello/events に JSON を送る", async () => {
    vi.stubEnv("LOAN_APPLICATION_API_URL", "http://backend.test");
    const fetchFn = vi.fn<typeof fetch>(async () => new Response("{}", { status: 202 }));

    expect(await sendHelloEvent("こんにちは", fetchFn)).toBe(true);

    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("http://backend.test/hello/events");
    expect(init?.method).toBe("POST");
    expect(init?.body).toBe('{"message":"こんにちは"}');
  });

  it("エラーの応答や、接続できないときは false を返す", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => new Response("error", { status: 503 }));

    expect(await sendHelloEvent("test", fetchFn)).toBe(false);
    expect(await sendHelloEvent("test", failingFetch)).toBe(false);
  });
});
