import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyVisitor } from "@/lib/turnstile-client";

describe("Turnstile client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("reports a token even when widget cleanup fails", async () => {
    let callback: (token: string) => void = () => {};
    vi.stubGlobal("window", {
      setTimeout,
      clearTimeout,
      turnstile: {
        render: (_: HTMLElement, options: { callback: (token: string) => void }) => {
          callback = options.callback;
          return "test-widget";
        },
        execute: () => callback("test-token"),
        remove: () => { throw new Error("Widget already removed"); },
      },
    });

    await expect(verifyVisitor({} as HTMLElement, "test", "fr", "card_quote")).resolves.toBe("test-token");
  });

  it("rejects a verification with no response even when widget cleanup fails", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("window", {
      setTimeout,
      clearTimeout,
      turnstile: {
        render: () => "test-widget",
        execute: () => {},
        remove: () => { throw new Error("Widget already removed"); },
      },
    });

    const result = expect(verifyVisitor({} as HTMLElement, "test", "fr", "card_quote")).rejects.toThrow("Turnstile verification failed");
    await vi.advanceTimersByTimeAsync(12_000);
    await result;
  });
});
