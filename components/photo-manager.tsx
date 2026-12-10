"use client";
import clsx from "clsx";
import { useRef, useState } from "react";
import { ImageAdd } from "@/components/hi";
import { photoPos, posStyle, withPos } from "@/lib/photo";

export const MAX_PHOTOS = 10;

/** Campaign photos in a grid. The first is the cover. Each can be repositioned inside its square, set as cover, or deleted. */
export function PhotoManager({ photos, onChange, upload }: { photos: string[]; onChange: (p: string[]) => void; upload: (f: File) => Promise<string | null> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, MAX_PHOTOS - photos.length);
    setUploading(list.length);
    let next = [...photos];
    for (const f of list) {
      const url = await upload(f);
      if (url) { next = [...next, url]; onChange(next); }
      setUploading((n) => n - 1);
    }
  };
  const replace = (from: string, to: string) => { onChange(photos.map((x) => (x === from ? to : x))); if (editing === from) setEditing(to); };

  return (
    <div>
      <div className="grid grid-cols-1 gap-[10px] lg:grid-cols-2">
        {photos.map((p, i) => (
          <div key={p.replace(/#.*$/, "")}>
            <Frame url={p} cover={i === 0} editing={editing === p} onMove={(to) => replace(p, to)} />
            <div className="mt-2 flex gap-2">
              <Pill onClick={() => setEditing(editing === p ? null : p)} active={editing === p}>{editing === p ? "Done" : "Reposition"}</Pill>
              {i !== 0 && <Pill onClick={() => { onChange([p, ...photos.filter((x) => x !== p)]); setEditing(null); }}>Set as cover</Pill>}
              <Pill danger onClick={() => { onChange(photos.filter((x) => x !== p)); if (editing === p) setEditing(null); }}>Delete</Pill>
            </div>
          </div>
        ))}
        {photos.length < MAX_PHOTOS && (
          <button type="button" onClick={() => input.current?.click()}
            className={clsx("flex aspect-square w-full flex-col items-center justify-center rounded-[20px] border border-dashed border-line px-4 text-center", !photos.length && "lg:col-span-2 lg:aspect-[2/1]")}>
            <ImageAdd className="h-10 w-10" />
            <span className="mt-3 text-headline font-semibold">Upload photos</span>
            <span className="mt-1 text-subhead text-charcoal-60">{photos.length ? `${MAX_PHOTOS - photos.length} more allowed.` : `Upload up to ${MAX_PHOTOS} photos.`}</span>
          </button>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <p className="mt-3 text-footnote text-charcoal-60">
        {uploading > 0 ? `Uploading ${uploading} ${uploading === 1 ? "photo" : "photos"}…`
          : photos.length ? "The first photo is your cover. Photos show as squares, so use Reposition to choose what fits."
          : "Select a cover photo for your campaign. Avoid showing documents, addresses or other people's faces."}
      </p>
    </div>
  );
}

function Frame({ url, cover, editing, onMove }: { url: string; cover: boolean; editing: boolean; onMove: (to: string) => void }) {
  const drag = useRef<{ x: number; y: number; px: number; py: number; w: number; h: number; nw: number; nh: number } | null>(null);
  const img = useRef<HTMLImageElement>(null);
  const down = (e: React.PointerEvent) => {
    if (!editing || !img.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = photoPos(url);
    const r = e.currentTarget.getBoundingClientRect();
    drag.current = { x: e.clientX, y: e.clientY, px: x, py: y, w: r.width, h: r.height, nw: img.current.naturalWidth || 1, nh: img.current.naturalHeight || 1 };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    // How far the image overflows the square, in pixels, decides how much 1% of position moves it.
    const scale = Math.max(d.w / d.nw, d.h / d.nh);
    const overX = d.nw * scale - d.w, overY = d.nh * scale - d.h;
    const x = overX > 0 ? d.px - ((e.clientX - d.x) / overX) * 100 : 50;
    const y = overY > 0 ? d.py - ((e.clientY - d.y) / overY) * 100 : 50;
    onMove(withPos(url, Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y))));
  };
  const up = () => { drag.current = null; };
  return (
    <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      className={`relative aspect-square overflow-hidden rounded-[20px] border border-line ${editing ? "cursor-move touch-none" : ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} onLoad={(e) => e.currentTarget.setAttribute("data-loaded", "true")} src={url} alt={cover ? "Cover photo" : "Campaign photo"} draggable={false} style={posStyle(url)} className="img-fade h-full w-full select-none object-cover" />
      {cover && <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-line bg-cream px-2.5 py-0.5 text-footnote">Cover</span>}
      {editing && <span className="pointer-events-none absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full border border-line bg-cream px-3 py-1 text-footnote">Drag to reposition</span>}
    </div>
  );
}

function Pill({ children, onClick, active, danger }: { children: React.ReactNode; onClick: () => void; active?: boolean; danger?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={`h-[38px] flex-1 rounded-full border px-3 text-subhead ${active ? "border-forest bg-forest text-cream" : "border-line"} ${danger ? "text-[#D92D20]" : ""}`}>
      {children}
    </button>
  );
}
