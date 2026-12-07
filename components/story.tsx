"use client";
import { useMemo } from "react";
import DOMPurify from "dompurify";
import { toHtml } from "./rich-editor";

let hooked = false;
function purifier() {
  if (!hooked && typeof window !== "undefined") {
    // Only YouTube embeds are allowed as iframes; links open safely in a new tab.
    DOMPurify.addHook("uponSanitizeElement", (node, data) => {
      if (data.tagName === "iframe") {
        const src = (node as Element).getAttribute("src") ?? "";
        if (!/^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\//i.test(src)) node.parentNode?.removeChild(node);
      }
    });
    DOMPurify.addHook("afterSanitizeAttributes", (node) => {
      if (node.tagName === "A") { node.setAttribute("target", "_blank"); node.setAttribute("rel", "noopener noreferrer nofollow"); }
    });
    hooked = true;
  }
  return DOMPurify;
}

/** Renders a campaign story (rich HTML or legacy plain text), sanitized. */
export function Story({ html, className }: { html: string; className?: string }) {
  const clean = useMemo(() => {
    if (typeof window === "undefined") return "";
    return purifier().sanitize(toHtml(html), {
      ALLOWED_TAGS: ["p", "br", "h2", "h3", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "blockquote", "img", "iframe", "div", "hr", "code"],
      ALLOWED_ATTR: ["href", "src", "alt", "title", "target", "rel", "class", "allowfullscreen", "frameborder", "width", "height", "data-youtube-video"],
      ADD_TAGS: ["iframe"],
    });
  }, [html]);
  return <div className={`story ${className ?? ""}`} dangerouslySetInnerHTML={{ __html: clean }} />;
}
