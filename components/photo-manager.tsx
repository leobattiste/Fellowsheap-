"use client";
import { useEffect, useRef, useState } from "react";
import { ImageAdd, MoreHorizontal } from "@/components/hi";

export const MAX_PHOTOS = 10;

/** Campaign photos. The first is the cover. Each photo's ⋯ menu sets it as cover or deletes it. */
export function PhotoManager({ photos, onChange, upload }: { photos: string[]; onChange: (p: string[]) => void; upload: (f: File) => Promise<string | null> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [menu, setMenu] = useState<string | null>(null);
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest("[data-photo-menu]")) setMenu(null); };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menu]);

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

  return (
    <div>
      {photos.length === 0 ? (
        <button type="button" onClick={() => input.current?.click()} className="flex w-full flex-col items-center rounded-[20px] border border-dashed border-line px-4 py-10 text-center">
          <ImageAdd className="h-10 w-10" />
          <span className="mt-3 text-headline font-semibold">Upload photos</span>
          <span className="mt-1 text-subhead text-charcoal-60">Upload up to {MAX_PHOTOS} photos.</span>
        </button>
      ) : (
        <>
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-[10px] overflow-x-auto scroll-px-4 px-4 pb-1"
          onScroll={(e) => { const el = e.currentTarget; const w = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? el.clientWidth; setSlide(Math.round(el.scrollLeft / (w + 10))); }}>
          {photos.map((p, i) => (
            <div key={p} className="relative w-[80%] shrink-0 snap-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt={i === 0 ? "Cover photo" : `Photo ${i + 1}`} className="block aspect-square w-full rounded-[14px] border border-line object-cover" />
              {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full border border-line bg-cream px-2 py-0.5 text-caption">Cover</span>}
              <div data-photo-menu className="absolute right-1.5 top-1.5">
                <button type="button" aria-label={`Options for photo ${i + 1}`} onClick={() => setMenu(menu === p ? null : p)}
                  className="grid h-8 w-8 place-items-center text-forest"><MoreHorizontal className="h-6 w-6" /></button>
                {menu === p && (
                  <div className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-[14px] border border-line bg-cream">
                    {i !== 0 && (
                      <button type="button" onClick={() => { onChange([p, ...photos.filter((x) => x !== p)]); setMenu(null); }}
                        className="flex h-[46px] w-full items-center border-b border-line px-3.5 text-body">Set as cover</button>
                    )}
                    <button type="button" onClick={() => { onChange(photos.filter((x) => x !== p)); setMenu(null); }}
                      className="flex h-[46px] w-full items-center px-3.5 text-body text-[#D92D20]">Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button type="button" onClick={() => input.current?.click()} aria-label="Add photos"
              className="grid aspect-square w-[80%] shrink-0 snap-start place-items-center rounded-[14px] border border-dashed border-line text-charcoal-60">
              <ImageAdd className="h-7 w-7" />
            </button>
          )}
        </div>
        {photos.length > 1 && (
          <div className="mt-3 flex justify-center gap-1.5" aria-hidden>
            {[...photos, ...(photos.length < MAX_PHOTOS ? ["+"] : [])].map((u, i) => <span key={u + i} className={`h-2 w-2 rounded-full ${i === slide ? "bg-forest" : "bg-line"}`} />)}
          </div>
        )}
        </>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <p className="mt-2 text-footnote text-charcoal-60">
        {uploading > 0 ? `Uploading ${uploading} ${uploading === 1 ? "photo" : "photos"}…`
          : photos.length ? `${photos.length} of ${MAX_PHOTOS}. The first photo is your cover. Use ⋯ to set a cover or delete a photo.`
          : "Select a cover photo for your campaign. Avoid showing documents, addresses or other people's faces."}
      </p>
    </div>
  );
}
