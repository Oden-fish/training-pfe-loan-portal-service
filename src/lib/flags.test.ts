import { InMemoryProvider, OpenFeature } from "@openfeature/server-sdk";
import { afterEach, describe, expect, it } from "vitest";
import { FLAG_DEFAULTS, getFlags } from "./flags";

describe("getFlags", () => {
  afterEach(async () => {
    await OpenFeature.clearProviders();
  });

  it("flagd が無いときは既定値になる", async () => {
    await expect(getFlags()).resolves.toEqual(FLAG_DEFAULTS);
  });

  it("プロバイダーが返す値を使う", async () => {
    // flagd の代わりに、メモリ上のプロバイダーで値を決める
    await OpenFeature.setProviderAndWait(
      new InMemoryProvider({
        debugEnabled: { variants: { on: true, off: false }, defaultVariant: "on", disabled: false },
        applicationsOpen: {
          variants: { on: true, off: false },
          defaultVariant: "off",
          disabled: false,
        },
      }),
    );

    await expect(getFlags()).resolves.toEqual({ debugEnabled: true, applicationsOpen: false });
  });
});
