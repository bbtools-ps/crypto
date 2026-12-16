import type { RefObject } from "react";
import { useEffect } from "react";

interface UseSanitizedHTMLOptions<T extends Element> {
  ref: RefObject<T | null>;
  html: string;
}

export function useSanitizedHTML<T extends Element>({
  ref,
  html,
}: UseSanitizedHTMLOptions<T>) {
  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    let isCancelled = false;

    void (async function () {
      if ("setHTML" in element && typeof element.setHTML === "function") {
        element.setHTML(html);
      } else {
        const DOMPurify = (await import("dompurify")).default;

        if (isCancelled) return;

        element.innerHTML = DOMPurify.sanitize(html, {
          ALLOW_ARIA_ATTR: false,
          ALLOW_DATA_ATTR: false,
          KEEP_CONTENT: false,
        });
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [ref, html]);
}
