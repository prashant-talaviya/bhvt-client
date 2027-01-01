import DOMPurify from "dompurify";
import { useEffect, useState } from "react";

export function cleanDescription(html: string) {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "em",
      "u",
      "s",
      "h2",
      "h3",
      "blockquote",
      "ol",
      "ul",
      "li",
      "a",
    ],
    ALLOWED_ATTR: ["href", "class"],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  }).replace(/ class="([^"]*)"/g, (_, name) =>
    /^ql-align-(center|right|justify)$/.test(name)
      ? ' class="' + name + '"'
      : "",
  );
}

export function ProductDescription({
  text,
  html,
}: {
  text?: string;
  html?: string;
}) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready && html ? (
    <div
      className="product-description"
      dangerouslySetInnerHTML={{ __html: cleanDescription(html) }}
    />
  ) : (
    <p className="whitespace-pre-line">{text}</p>
  );
}
