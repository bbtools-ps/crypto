import { act, renderHook, waitFor } from "@testing-library/react";
import type { DOMPurify } from "dompurify";
import type { RefObject } from "react";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";

afterEach(() => {
  vi.doUnmock("dompurify");
  vi.resetModules();
});

describe("useSanitizedHTML", () => {
  it("uses the native Sanitizer API without loading DOMPurify", async () => {
    const factory = vi.fn(() => ({
      default: { sanitize: vi.fn() } as unknown as DOMPurify,
    }));
    vi.doMock("dompurify", factory);
    const { useSanitizedHTML } = await import("./useSanitizedHTML");
    const element = document.createElement("div");
    const setHTML = vi.fn();
    Object.defineProperty(element, "setHTML", { value: setHTML });
    const ref = { current: element } as RefObject<HTMLDivElement>;

    renderHook(() => useSanitizedHTML({ ref, html: "<strong>safe</strong>" }));

    expect(setHTML).toHaveBeenCalledWith("<strong>safe</strong>");
    expect(factory).not.toHaveBeenCalled();
  });

  it("loads DOMPurify when the native API is unavailable", async () => {
    const sanitize = vi.fn(() => "<strong>safe</strong>");
    const factory = vi.fn(() => ({
      default: { sanitize } as unknown as DOMPurify,
    }));
    vi.doMock("dompurify", factory);
    const { useSanitizedHTML } = await import("./useSanitizedHTML");
    const element = document.createElement("div");
    const ref = { current: element } as RefObject<HTMLDivElement>;
    const html = '<strong>safe</strong><img src="x" onerror="alert(1)">';

    renderHook(() => useSanitizedHTML({ ref, html }));

    await waitFor(() =>
      expect(element.innerHTML).toBe("<strong>safe</strong>")
    );
    expect(factory).toHaveBeenCalledOnce();
    expect(sanitize).toHaveBeenCalledWith(html, {
      ALLOW_ARIA_ATTR: false,
      ALLOW_DATA_ATTR: false,
      KEEP_CONTENT: false,
    });
  });

  it("does not apply stale HTML after the value changes", async () => {
    let releaseImport: () => void = () => {};
    const importPending = new Promise<void>((resolve) => {
      releaseImport = resolve;
    });
    const sanitize = vi.fn((html: string) => html);
    vi.doMock("dompurify", async () => {
      await importPending;
      return { default: { sanitize } as unknown as DOMPurify };
    });
    const { useSanitizedHTML } = await import("./useSanitizedHTML");
    const element = document.createElement("div");
    const ref = { current: element } as RefObject<HTMLDivElement>;
    const { rerender } = renderHook(
      ({ html }: { html: string }) => useSanitizedHTML({ ref, html }),
      { initialProps: { html: "<strong>stale</strong>" } }
    );

    rerender({ html: "<strong>latest</strong>" });
    await act(async () => releaseImport());

    await waitFor(() =>
      expect(element.innerHTML).toBe("<strong>latest</strong>")
    );
  });
});
