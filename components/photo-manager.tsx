"use client";
import { useRef, useState } from "react";
import { DndContext, closestCenter, PointerSensor, TouchSensor, KeyboardSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import { ImageAdd, Trash2, Star, DragHandle } from "@/components/hi";

export const MAX_PHOTOS = 10;

/** Photos for a campaign. The first photo is the cover. Drag to reorder, star to make cover, trash to delete. */
export function PhotoManager({ photos, onChange, upload }: { photos: string[]; onChange: (p: string[]) => void; upload: (f: File) => Promise<string | null> }) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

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
  const end = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    onChange(arrayMove(photos, photos.indexOf(String(e.active.id)), photos.indexOf(String(e.over.id))));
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
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
          <SortableContext items={photos} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <Tile key={p} url={p} index={i}
                  onCover={() => onChange([p, ...photos.filter((x) => x !== p)])}
                  onDelete={() => onChange(photos.filter((x) => x !== p))} />
              ))}
              {photos.length < MAX_PHOTOS && (
                <button type="button" onClick={() => input.current?.click()} aria-label="Add photos"
                  className="grid aspect-square place-items-center rounded-[14px] border border-dashed border-line text-charcoal-60">
                  <ImageAdd className="h-7 w-7" />
                </button>
              )}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      <p className="mt-2 text-footnote text-charcoal-60">
        {uploading > 0 ? `Uploading ${uploading} ${uploading === 1 ? "photo" : "photos"}…`
          : photos.length ? `${photos.length} of ${MAX_PHOTOS}. The first photo is your cover. Drag to reorder, or tap the star to choose a cover.`
          : "Select a cover photo for your campaign. Avoid showing documents, addresses or other people's faces."}
      </p>
    </div>
  );
}

function Tile({ url, index, onCover, onDelete }: { url: string; index: number; onCover: () => void; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: url });
  const cover = index === 0;
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={clsx("relative aspect-square touch-manipulation overflow-hidden rounded-[14px] border", cover ? "border-forest" : "border-line", isDragging && "z-10 opacity-80")}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={cover ? "Cover photo" : `Photo ${index + 1}`} className="h-full w-full select-none object-cover" draggable={false} />
      <button type="button" {...attributes} {...listeners} aria-label={`Drag to reorder photo ${index + 1}`}
        className="absolute inset-0 cursor-grab active:cursor-grabbing" />
      {cover && <span className="pointer-events-none absolute left-1.5 top-1.5 rounded-full border border-line bg-cream px-2 py-0.5 text-caption">Cover</span>}
      <span className="pointer-events-none absolute bottom-1.5 left-1.5 grid h-7 w-7 place-items-center rounded-full border border-line bg-cream"><DragHandle className="h-4 w-4" /></span>
      <div className="absolute right-1.5 top-1.5 flex flex-col gap-1">
        {!cover && (
          <button type="button" onClick={onCover} aria-label="Make cover photo" className="grid h-7 w-7 place-items-center rounded-full border border-line bg-cream"><Star className="h-4 w-4" /></button>
        )}
        <button type="button" onClick={onDelete} aria-label={`Delete photo ${index + 1}`} className="grid h-7 w-7 place-items-center rounded-full border border-line bg-cream"><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
