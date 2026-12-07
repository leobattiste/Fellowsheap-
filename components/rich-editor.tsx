"use client";
import { useEffect, useRef, useState } from "react";
import { useEditor, EditorContent, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import Placeholder from "@tiptap/extension-placeholder";
import clsx from "clsx";
import { ImageAdd, LinkIcon, Video, Undo, Redo, ListBullets, ListNumbers, Quote } from "@/components/hi";
import { Button, Sheet } from "./ui";

type InsertKind = null | "link" | "image-url" | "video";

/**
 * Story editor: headings, bold, italic, underline, lists, quotes and links,
 * plus photos (upload or link) and YouTube videos. Produces HTML.
 */
export function RichEditor({ value, onChange, onTextLength, upload, placeholder }: {
  value: string;
  onChange: (html: string) => void;
  onTextLength?: (n: number) => void;
  upload: (file: File) => Promise<string | null>;
  placeholder?: string;
}) {
  const [insert, setInsert] = useState<InsertKind>(null);
  const [url, setUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const loaded = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" } } }),
      Image.configure({ HTMLAttributes: { class: "rounded-[14px]" } }),
      Youtube.configure({ nocookie: true, width: 640, height: 360, HTMLAttributes: { class: "w-full aspect-video rounded-[14px]" } }),
      Placeholder.configure({ placeholder: placeholder ?? "Tell your story" }),
    ],
    content: toHtml(value),
    editorProps: { attributes: { class: "story min-h-[220px] px-4 py-3 text-body outline-none", "aria-label": "Story" } },
    onUpdate: ({ editor: e }) => { onChange(e.isEmpty ? "" : e.getHTML()); onTextLength?.(e.getText().trim().length); },
    onCreate: ({ editor: e }) => onTextLength?.(e.getText().trim().length),
  });

  // Load an existing story once it arrives (editing a saved campaign)
  useEffect(() => {
    if (!editor || loaded.current || !value) return;
    if (editor.isEmpty) { editor.commands.setContent(toHtml(value)); onTextLength?.(editor.getText().trim().length); }
    loaded.current = true;
  }, [editor, value]); // eslint-disable-line react-hooks/exhaustive-deps

  const pickImage = async (files: FileList | null) => {
    if (!files?.length || !editor) return;
    setUploading(true);
    for (const f of Array.from(files).slice(0, 4)) {
      const src = await upload(f);
      if (src) editor.chain().focus().setImage({ src, alt: "" }).run();
    }
    setUploading(false);
  };

  const applyInsert = () => {
    if (!editor) return;
    const u = url.trim();
    if (insert === "link") {
      if (!u) editor.chain().focus().extendMarkRange("link").unsetLink().run();
      else editor.chain().focus().extendMarkRange("link").setLink({ href: /^https?:\/\//i.test(u) ? u : `https://${u}` }).run();
    } else if (insert === "image-url" && /^https:\/\//i.test(u)) {
      editor.chain().focus().setImage({ src: u, alt: "" }).run();
    } else if (insert === "video" && u) {
      editor.chain().focus().setYoutubeVideo({ src: u }).run();
    }
    setInsert(null); setUrl("");
  };

  return (
    <div className="overflow-hidden rounded-[20px] border border-line">
      {editor && <Toolbar editor={editor} onInsert={(k) => { setUrl(k === "link" ? editor.getAttributes("link").href ?? "" : ""); setInsert(k); }} onUpload={() => file.current?.click()} />}
      <EditorContent editor={editor} />
      {uploading && <p className="px-4 pb-3 text-footnote text-charcoal-60" role="status">Uploading photo…</p>}
      <input ref={file} type="file" accept="image/*" multiple hidden onChange={(e) => { pickImage(e.target.files); e.target.value = ""; }} />

      <Sheet open={insert !== null} onClose={() => setInsert(null)} title={insert === "link" ? "Add a link" : insert === "video" ? "Add a YouTube video" : "Add a photo from a link"} detent="medium">
        <div className="px-4 pb-[calc(20px+var(--safe-bottom))] pt-1">
          <p className="text-subhead text-charcoal-60">
            {insert === "link" ? "Select text first, then paste the web address. Leave empty to remove a link." : insert === "video" ? "Paste a YouTube link." : "Paste a link to an image that starts with https://."}
          </p>
          <input value={url} onChange={(e) => setUrl(e.target.value)} autoFocus inputMode="url" autoCapitalize="none" placeholder="https://"
            className="mt-4 h-[46px] w-full rounded-full border border-line px-4 text-body outline-none placeholder:text-charcoal-60" aria-label="Web address" />
          <Button className="mt-3 w-full" onClick={applyInsert}>{insert === "link" ? "Save link" : "Insert"}</Button>
        </div>
      </Sheet>
    </div>
  );
}

function Toolbar({ editor, onInsert, onUpload }: { editor: Editor; onInsert: (k: InsertKind) => void; onUpload: () => void }) {
  const [, force] = useState(0);
  useEffect(() => {
    const f = () => force((x) => x + 1);
    editor.on("selectionUpdate", f); editor.on("transaction", f);
    return () => { editor.off("selectionUpdate", f); editor.off("transaction", f); };
  }, [editor]);

  const b = (label: string, active: boolean, run: () => void, content: React.ReactNode, disabled = false) => (
    <button type="button" key={label} aria-label={label} aria-pressed={active} disabled={disabled}
      onMouseDown={(e) => e.preventDefault()} onClick={run}
      className={clsx("grid h-9 min-w-9 shrink-0 place-items-center rounded-full px-2 text-subhead disabled:opacity-30", active ? "bg-forest text-cream" : "text-forest")}>
      {content}
    </button>
  );
  const c = () => editor.chain().focus();
  return (
    <div className="no-scrollbar flex gap-0.5 overflow-x-auto border-b border-line p-1.5" role="toolbar" aria-label="Formatting">
      {b("Heading", editor.isActive("heading", { level: 2 }), () => c().toggleHeading({ level: 2 }).run(), <span className="font-bold">H</span>)}
      {b("Bold", editor.isActive("bold"), () => c().toggleBold().run(), <span className="font-bold">B</span>)}
      {b("Italic", editor.isActive("italic"), () => c().toggleItalic().run(), <span className="italic">I</span>)}
      {b("Underline", editor.isActive("underline"), () => c().toggleUnderline().run(), <span className="underline">U</span>)}
      {b("Bulleted list", editor.isActive("bulletList"), () => c().toggleBulletList().run(), <ListBullets className="h-5 w-5" />)}
      {b("Numbered list", editor.isActive("orderedList"), () => c().toggleOrderedList().run(), <ListNumbers className="h-5 w-5" />)}
      {b("Quote", editor.isActive("blockquote"), () => c().toggleBlockquote().run(), <Quote className="h-5 w-5" />)}
      <span className="mx-1 my-1.5 w-px shrink-0 bg-line" aria-hidden />
      {b("Link", editor.isActive("link"), () => onInsert("link"), <LinkIcon className="h-5 w-5" />)}
      {b("Upload a photo", false, onUpload, <ImageAdd className="h-5 w-5" />)}
      {b("Photo from a link", false, () => onInsert("image-url"), <span className="text-footnote">URL</span>)}
      {b("YouTube video", false, () => onInsert("video"), <Video className="h-5 w-5" />)}
      <span className="mx-1 my-1.5 w-px shrink-0 bg-line" aria-hidden />
      {b("Undo", false, () => c().undo().run(), <Undo className="h-5 w-5" />, !editor.can().undo())}
      {b("Redo", false, () => c().redo().run(), <Redo className="h-5 w-5" />, !editor.can().redo())}
    </div>
  );
}

/** Older stories are plain text: turn them into paragraphs. */
export function toHtml(v: string) {
  if (!v) return "";
  if (/<(p|h[1-6]|ul|ol|blockquote|img|div|br)\b/i.test(v)) return v;
  return v.split(/\n{2,}/).map((p) => `<p>${p.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>")}</p>`).join("");
}

/** Plain text of a story, for cards, search and length checks. */
export function storyText(v: string) {
  return v.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|h\d|li|blockquote)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\n{3,}/g, "\n\n").trim();
}
