import { useEffect, useRef, useState } from "react";
import { cleanDescription } from "../product-description";
import "quill/dist/quill.snow.css";

export function DescriptionEditor({
  text,
  html,
}: {
  text: string;
  html: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState({ text, html });
  useEffect(() => {
    const container = host.current!;
    let disposed = false;
    void import("quill").then(({ default: Quill }) => {
      if (disposed) return;
      const editor = new Quill(
        container.appendChild(document.createElement("div")),
        {
          theme: "snow",
          placeholder: "Describe your product…",
          formats: [
            "header",
            "bold",
            "italic",
            "underline",
            "strike",
            "list",
            "blockquote",
            "align",
            "link",
          ],
          modules: {
            toolbar: [
              [{ header: [2, 3, false] }],
              ["bold", "italic", "underline", "strike"],
              [{ list: "bullet" }, { list: "ordered" }, "blockquote"],
              [{ align: [] }],
              ["link", "clean"],
            ],
          },
        },
      );
      editor.root.setAttribute("aria-label", "Description");
      editor.root.setAttribute("role", "textbox");
      editor.root.setAttribute("aria-multiline", "true");
      if (html) editor.clipboard.dangerouslyPasteHTML(cleanDescription(html));
      else editor.setText(text);
      editor.history.clear();
      editor.on("text-change", () => {
        const value = editor.getText().trimEnd();
        setDraft({
          text: value,
          html: value
            ? cleanDescription(
                editor.getSemanticHTML().replaceAll("&nbsp;", " "),
              )
            : "",
        });
      });
    });
    return () => {
      disposed = true;
      container.replaceChildren();
    };
  }, [text, html]);
  return (
    <div className="col-span-full min-w-0">
      <div className="mb-2 font-semibold">Description</div>
      <input type="hidden" name="description" value={draft.text} />
      <input type="hidden" name="descriptionHtml" value={draft.html} />
      <div ref={host} className="description-editor" />
      <div className="mt-1 text-right text-xs">
        {draft.text.length.toLocaleString()} / 10,000 characters
      </div>
    </div>
  );
}
