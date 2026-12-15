import type { DOMPurify } from "dompurify";

interface SanitizerElement extends Element {
  setHTML(html: string): void;
}

let domPurifyPromise: Promise<DOMPurify> | undefined;

function loadDOMPurify() {
  domPurifyPromise ??= import("dompurify").then(
    (module) => module.default ?? module
  );

  return domPurifyPromise;
}

function supportsSanitizer(element: Element): element is SanitizerElement {
  return "setHTML" in element && typeof element.setHTML === "function";
}

export async function setSanitizedHTML(
  element: Element,
  html: string,
  isCancelled?: () => boolean
) {
  if (supportsSanitizer(element)) {
    element.setHTML(html);
    return;
  }

  const DOMPurify = await loadDOMPurify();

  if (isCancelled?.()) {
    return;
  }

  element.innerHTML = DOMPurify.sanitize(html, {
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}
