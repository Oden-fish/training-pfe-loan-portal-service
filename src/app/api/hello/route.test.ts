import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("GET /api/hello", () => {
  it("サービス名とあいさつを JSON で返す", async () => {
    const res = GET();

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(await res.json()).toEqual({ service: "loan-portal-service", message: "Hello, World" });
  });
});
