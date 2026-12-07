"use client";
import { useEffect, useRef, useState } from "react";
import { ImageAdd, MoreHorizontal, Star, Trash2 } from "@/components/hi";

export const MAX_PHOTOS = 10;

/** Campaign photos. The first is the cover. Each photo's ⋯ menu sets it as cover or deletes it. */
export function PhotoManager({ photos, onChange, upload }: { photos: string[]; onChange: (p: string[]) => void; upload: (f: File) => Promise<string | null> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [menu, setMenu] = useState<string | null>(null);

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
        <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-3">
          {photos.map((p, i) => (
            <div key={p} className={`relative overflow-hidden rounded-[14px] border ${i === 0 ? "border-forest" : "border-line"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt={i === 0 ? "Cover photo" : `Photo ${i + 1}`} className="block h-auto w-full" />
              {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full border border-line bg-cream px-2 py-0.5 text-caption">Cover</span>}
              <div data-photo-menu className="absolute right-1.5 top-1.5">
                <button type="button" aria-label={`Options for photo ${i + 1}`} onClick={() => setMenu(menu === p ? null : p)}
                  className="grid h-8 w-8 place-items-center rounded-full border border-line bg-cream"><MoreHorizontal className="h-5 w-5" /></button>
                {menu === p && (
                  <div className="absolute right-0 top-9 z-10 w-44 overflow-hidden rounded-[14px] border border-line bg-cream">
                    {i !== 0 && (
                      <button type="button" onClick={() => { onChange([p, ...photos.filter((x) => x !== p)]); setMenu(null); }}
                        className="flex h-[46px] w-full items-center gap-2.5 border-b border-line px-3.5 text-body"><Star className="h-5 w-5" />Make cover</button>
                    )}
                    <button type="button" onClick={() => { onChange(photos.filter((x) => x !== p)); setMenu(null); }}
                      className="flex h-[46px] w-full items-center gap-2.5 px-3.5 text-body text-[#D92D20]"><Trash2 className="h-5 w-5" />Delete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button type="button" onClick={() => input.current?.click()} aria-label="Add photos"
              className="grid aspect-square place-items-center rounded-[14px] border border-dashed border-line text-charcoal-60">
              <ImageAdd className="h-7 w-7" />
            </button>
          )}
        </div>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <p className="mt-2 text-footnote text-charcoal-60">
        {uploading > 0 ? `Uploading ${uploading} ${uploading === 1 ? "photo" : "photos"}…`
          : photos.length ? `${photos.length} of ${MAX_PHOTOS}. The first photo is your cover. Use ⋯ to change the cover or delete a photo.`
          : "Select a cover photo for your campaign. Avoid showing documents, addresses or other people's faces."}
      </p>
    </div>
  );
}
