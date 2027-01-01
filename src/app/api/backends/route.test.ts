import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const connected = async () => Response.json({ service: "test", message: "Hello, World" });

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("GET /api/backends", () => {
  it("すべてのバックエンドに接続できるときは ok が true", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>(connected));
    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      ok: true,
      backends: {
        "loan-application-service": true,
        "loan-status-service": true,
        "loan-notification-service": true,
      },
    });
  });

  it("接続できないバックエンドがあるときは ok が false", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async (url) => {
        if (String(url).includes("loan-status")) {
          throw new TypeError("fetch failed");
        }
        return connected();
      }),
    );
    const res = await GET();

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      ok: false,
      backends: { "loan-application-service": true, "loan-status-service": false },
    });
  });
});
