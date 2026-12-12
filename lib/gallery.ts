import { getSupabase, errText } from "./supabase";

/** A photo a person shares on their profile, with an optional caption. */
export interface GalleryPhoto { id: string; userId: string; url: string; caption: string; createdAt: string }
export const GALLERY_MAX = 60;
export const CAPTION_MAX = 300;

type Row = { id: string; user_id: string; url: string; caption: string | null; created_at: string };
const toPhoto = (r: Row): GalleryPhoto => ({ id: r.id, userId: r.user_id, url: r.url, caption: r.caption ?? "", createdAt: r.created_at });

/* Preview mode keeps the gallery in this browser. */
const KEY = "racs:gallery:v1";
const loadDemo = (): GalleryPhoto[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as GalleryPhoto[]; } catch { return []; } };
const saveDemo = (l: GalleryPhoto[]) => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* storage full */ } };

export async function listGallery(userId: string): Promise<GalleryPhoto[]> {
  const sb = getSupabase();
  if (!sb) return loadDemo().filter((p) => p.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { data, error } = await sb.from("profile_photos").select("id, user_id, url, caption, created_at").eq("user_id", userId).order("created_at", { ascending: false });
  if (error) return [];
  return ((data as Row[]) ?? []).map(toPhoto);
}

export async function addGalleryPhoto(userId: string, url: string, caption: string): Promise<GalleryPhoto> {
  const sb = getSupabase();
  const clean = caption.trim().slice(0, CAPTION_MAX);
  if (!sb) {
    const p: GalleryPhoto = { id: `g-${Date.now()}`, userId, url, caption: clean, createdAt: new Date().toISOString() };
    saveDemo([p, ...loadDemo()]); return p;
  }
  const { data, error } = await sb.from("profile_photos").insert({ user_id: userId, url, caption: clean }).select("id, user_id, url, caption, created_at").single();
  if (error) throw new Error(error.message.includes("row-level security") ? `You can share up to ${GALLERY_MAX} photos` : errText(error));
  return toPhoto(data as Row);
}

export async function setGalleryCaption(id: string, caption: string): Promise<void> {
  const sb = getSupabase();
  const clean = caption.trim().slice(0, CAPTION_MAX);
  if (!sb) { saveDemo(loadDemo().map((p) => (p.id === id ? { ...p, caption: clean } : p))); return; }
  const { error } = await sb.from("profile_photos").update({ caption: clean }).eq("id", id);
  if (error) throw new Error(errText(error));
}

export async function deleteGalleryPhoto(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) { saveDemo(loadDemo().filter((p) => p.id !== id)); return; }
  const { error } = await sb.from("profile_photos").delete().eq("id", id);
  if (error) throw new Error(errText(error));
}
