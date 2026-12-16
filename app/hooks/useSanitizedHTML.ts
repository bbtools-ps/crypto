import type { DOMPurify } from "dompurify";
import type { RefObject } from "react";
import { useEffect } from "react";

const SANITIZER_ELEMENTS = [
  "a",
  "abbr",
  "article",
  "aside",
  "b",
  "blockquote",
  "br",
  "cite",
  "code",
  "dd",
  "div",
  "dl",
  "dt",
  "em",
  "figcaption",
  "figure",
  "font",
  "footer",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "header",
  "hr",
  "i",
  "img",
  "li",
  "main",
  "mark",
  "nav",
  "ol",
  "p",
  "pre",
  "q",
  "s",
  "section",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "table",
  "tbody",
  "td",
  "tfoot",
  "th",
  "thead",
  "time",
  "tr",
  "u",
  "ul",
];

const SANITIZER_ATTRIBUTES = [
  "align",
  "alt",
  "cite",
  "class",
  "color",
  "colspan",
  "datetime",
  "face",
  "height",
  "href",
  "rel",
  "reversed",
  "rowspan",
  "size",
  "src",
  "start",
  "style",
  "target",
  "title",
  "type",
  "valign",
  "width",
];

let domPurifyPromise: Promise<DOMPurify> | undefined;

function loadDOMPurify() {
  domPurifyPromise ??= import("dompurify").then((mod) => mod.default);
  return domPurifyPromise;
}

function openExternalLinksInNewTab(element: HTMLElement) {
  for (const anchor of element.querySelectorAll("a[href]")) {
    if (/^https?:\/\//i.test(anchor.getAttribute("href") || "")) {
      anchor.setAttribute("target", "_blank");
      anchor.setAttribute("rel", "noopener noreferrer");
    }
  }
}

interface UseSanitizedHTMLOptions<T extends HTMLElement> {
  ref: RefObject<T | null>;
  html: string;
}

export function useSanitizedHTML<T extends HTMLElement>({
  ref,
  html,
}: UseSanitizedHTMLOptions<T>) {
  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    let isCancelled = false;

    void (async function () {
      if ("setHTML" in element && typeof element.setHTML === "function") {
        element.setHTML(html, {
          sanitizer: {
            elements: SANITIZER_ELEMENTS,
            attributes: SANITIZER_ATTRIBUTES,
          },
        });
        openExternalLinksInNewTab(element);
      } else {
        const DOMPurify = await loadDOMPurify();

        if (isCancelled) return;

        element.innerHTML = DOMPurify.sanitize(html, {
          ALLOWED_TAGS: [...SANITIZER_ELEMENTS, "#text"],
          ALLOWED_ATTR: SANITIZER_ATTRIBUTES,
          ALLOW_ARIA_ATTR: false,
          ALLOW_DATA_ATTR: false,
          KEEP_CONTENT: false,
        });
        openExternalLinksInNewTab(element);
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [ref, html]);
}
