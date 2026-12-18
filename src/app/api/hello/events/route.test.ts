import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendHelloEvent } from "@/lib/backend";
import { FLAG_DEFAULTS, getFlags } from "@/lib/flags";
import { POST } from "./route";

vi.mock("@/lib/backend", () => ({ sendHelloEvent: vi.fn() }));
vi.mock("@/lib/flags", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/flags")>()),
  getFlags: vi.fn(),
}));

function post(message: string) {
  const body = new FormData();
  body.set("message", message);
  return POST(new Request("http://portal.test/api/hello/events", { method: "POST", body }));
}

describe("POST /api/hello/events", () => {
  beforeEach(() => {
    vi.mocked(sendHelloEvent).mockReset();
    vi.mocked(getFlags).mockResolvedValue({ ...FLAG_DEFAULTS });
  });

  it.each([true, false])("送信の結果(%s)を付けてトップの画面に戻す", async (sent) => {
    vi.mocked(sendHelloEvent).mockResolvedValue(sent);

    const res = await post("こんにちは");

    expect(sendHelloEvent).toHaveBeenCalledWith("こんにちは");
    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(`/?sent=${sent}`);
  });

  it("メッセージが空のときは送らない", async () => {
    const res = await post(" ");

    expect(sendHelloEvent).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBe("/?sent=false");
  });

  it("受付を止めているとき(applicationsOpen が off)は送らない", async () => {
    vi.mocked(getFlags).mockResolvedValue({ ...FLAG_DEFAULTS, applicationsOpen: false });

    const res = await post("こんにちは");

    expect(sendHelloEvent).not.toHaveBeenCalled();
    expect(res.headers.get("location")).toBe("/?sent=closed");
  });
});
