import { afterEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("GET /api/hello", () => {
  it("サービス名、あいさつ、バージョンを JSON で返す", async () => {
    vi.stubEnv("APP_VERSION", "sha-1234567");
    const res = GET();

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({
      service: "loan-portal-service",
      message: "Hello, World",
      version: "sha-1234567",
    });
  });

  it("APP_VERSION が無いときのバージョンは dev", async () => {
    vi.stubEnv("APP_VERSION", undefined);

    expect((await GET().json()).version).toBe("dev");
  });
});
