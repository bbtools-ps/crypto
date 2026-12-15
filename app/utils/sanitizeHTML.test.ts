import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import type { DOMPurify } from "dompurify";

afterEach(() => {
  vi.doUnmock("dompurify");
  vi.resetModules();
});

describe("setSanitizedHTML", () => {
  it("uses the native Sanitizer API without loading DOMPurify", async () => {
    const factory = vi.fn(() => ({
      default: { sanitize: vi.fn() } as unknown as DOMPurify,
    }));
    vi.doMock("dompurify", factory);
    const { setSanitizedHTML } = await import("./sanitizeHTML");
    const element = document.createElement("div");
    const setHTML = vi.fn();
    Object.defineProperty(element, "setHTML", { value: setHTML });

    await setSanitizedHTML(element, "<strong>safe</strong>");

    expect(setHTML).toHaveBeenCalledWith("<strong>safe</strong>");
    expect(factory).not.toHaveBeenCalled();
  });

  it("loads DOMPurify and sanitizes when the native API is unavailable", async () => {
    const sanitize = vi.fn(() => "<strong>safe</strong>");
    const factory = vi.fn(() => ({
      default: { sanitize } as unknown as DOMPurify,
    }));
    vi.doMock("dompurify", factory);
    const { setSanitizedHTML } = await import("./sanitizeHTML");
    const element = document.createElement("div");

    await setSanitizedHTML(
      element,
      '<strong>safe</strong><img src="x" onerror="alert(1)">'
    );

    expect(factory).toHaveBeenCalledOnce();
    expect(sanitize).toHaveBeenCalledWith(
      '<strong>safe</strong><img src="x" onerror="alert(1)">',
      {
        ALLOW_ARIA_ATTR: false,
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: false,
      }
    );
    expect(element.innerHTML).toBe("<strong>safe</strong>");
  });

  it("does not apply a fallback result after its operation is cancelled", async () => {
    let releaseImport: () => void = () => {};
    const importPending = new Promise<void>((resolve) => {
      releaseImport = resolve;
    });
    const sanitize = vi.fn(() => "<strong>stale</strong>");
    vi.doMock("dompurify", async () => {
      await importPending;
      return { default: { sanitize } as unknown as DOMPurify };
    });
    const { setSanitizedHTML } = await import("./sanitizeHTML");
    const element = document.createElement("div");
    let cancelled = false;

    const result = setSanitizedHTML(
      element,
      "<strong>stale</strong>",
      () => cancelled
    );
    cancelled = true;
    releaseImport();
    await result;

    expect(sanitize).not.toHaveBeenCalled();
    expect(element.innerHTML).toBe("");
  });
});
