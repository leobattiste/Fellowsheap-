import { errText, getSupabase } from "./supabase";

/** Photo posts by approved partners. Anyone signed in can like, comment and bookmark. */
export interface PostAuthor { id: string; name: string; username: string | null; avatarUrl: string | null; verified?: boolean }
export interface PostComment { id: string; body: string; createdAt: string; author: PostAuthor }
export interface Post {
  id: string; photos: string[]; caption: string; createdAt: string; author: PostAuthor;
  likes: number; comments: number; liked: boolean; saved: boolean;
}
export interface PostDetail extends Post { commentList: PostComment[] }
export type FeedMode = "all" | "author" | "saved";
export const POST_PHOTOS_MAX = 10;
export const POST_CAPTION_MAX = 2200;
export const COMMENT_MAX = 500;

type Row = Record<string, unknown>;
const toAuthor = (a: Row): PostAuthor => ({ id: String(a.id), name: String(a.name ?? "Member"), username: (a.username as string) ?? null, avatarUrl: (a.avatar_url as string) ?? null, verified: Boolean(a.verified) });
const toPost = (r: Row): PostDetail => ({
  id: String(r.id), photos: (r.photos as string[]) ?? [], caption: String(r.caption ?? ""), createdAt: String(r.created_at), author: toAuthor((r.author as Row) ?? {}),
  likes: Number(r.likes ?? 0), comments: Number(r.comments ?? 0), liked: Boolean(r.liked), saved: Boolean(r.saved),
  commentList: ((r.comment_list as Row[]) ?? []).map((c) => ({ id: String(c.id), body: String(c.body), createdAt: String(c.created_at), author: toAuthor(c.author as Row) })),
});

/* ---------- preview (demo) data, kept in this browser ---------- */
interface Demo { posts: PostDetail[] }
const KEY = "fittted:posts:v1";
const px = (id: number) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1080`;
const seed = (): Demo => {
  const nancy = { id: "u-nancy", name: "Nancy Jose", username: "nancy10", avatarUrl: null, verified: true };
  const jaylen = { id: "u-jaylen", name: "Jaylen Brooks", username: "jaylen", avatarUrl: null, verified: true };
  const amara = { id: "u-amara", name: "Amara Okafor", username: "amara", avatarUrl: null, verified: true };
  const at = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
  return { posts: [
    { id: "p1", author: nancy, photos: [px(6456303)], caption: "Saturday squats with a new partner. Book me for weekend mornings.", createdAt: at(3), likes: 24, comments: 1, liked: false, saved: false,
      commentList: [{ id: "c1", body: "Great session, see you next week!", createdAt: at(2), author: { id: "u-sam", name: "Sam Reyes", username: "samreyes", avatarUrl: null } }] },
    { id: "p2", author: jaylen, photos: [px(6551076), px(6456303)], caption: "Rowing intervals before class. 20 minutes, all out.", createdAt: at(20), likes: 41, comments: 0, liked: false, saved: false, commentList: [] },
    { id: "p3", author: amara, photos: [px(6551076)], caption: "Pilates and a lake walk after. Low intensity, good company.", createdAt: at(50), likes: 17, comments: 0, liked: false, saved: false, commentList: [] },
  ] };
};
const load = (): Demo => { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) as Demo; } catch { /* ignore */ } const d = seed(); save(d); return d; };
const save = (d: Demo) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* ignore */ } };
const patch = (id: string, f: (p: PostDetail) => PostDetail) => { const d = load(); save({ posts: d.posts.map((p) => (p.id === id ? f(p) : p)) }); };

/* ---------- API ---------- */
export async function listFeed(mode: FeedMode = "all", author?: string, before?: string): Promise<Post[]> {
  const sb = getSupabase();
  if (!sb) {
    let l = load().posts;
    if (mode === "author") l = l.filter((p) => p.author.id === author);
    if (mode === "saved") l = l.filter((p) => p.saved);
    if (before) l = l.filter((p) => p.createdAt < before);
    return l.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 20);
  }
  const { data, error } = await sb.rpc("feed", { p_mode: mode, p_author: author ?? null, p_before: before ?? null });
  if (error) throw new Error(errText(error));
  return ((data as Row[]) ?? []).map(toPost);
}

export async function getPost(id: string): Promise<PostDetail | null> {
  const sb = getSupabase();
  if (!sb) return load().posts.find((p) => p.id === id) ?? null;
  const { data, error } = await sb.rpc("post_detail", { p_post: id });
  if (error) throw new Error(errText(error));
  return data ? toPost(data as Row) : null;
}

export async function createPost(me: PostAuthor, photos: string[], caption: string): Promise<string> {
  const clean = caption.trim().slice(0, POST_CAPTION_MAX);
  const sb = getSupabase();
  if (!sb) {
    const p: PostDetail = { id: `p-${Date.now()}`, author: { ...me, verified: true }, photos, caption: clean, createdAt: new Date().toISOString(), likes: 0, comments: 0, liked: false, saved: false, commentList: [] };
    save({ posts: [p, ...load().posts] }); return p.id;
  }
  const { data, error } = await sb.from("posts").insert({ author_id: me.id, photos: photos.slice(0, POST_PHOTOS_MAX), caption: clean }).select("id").single();
  if (error) throw new Error(error.message.includes("row-level security") ? "Only approved partners can post" : errText(error));
  return String((data as Row).id);
}

export async function deletePost(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) { save({ posts: load().posts.filter((p) => p.id !== id) }); return; }
  const { error } = await sb.from("posts").delete().eq("id", id);
  if (error) throw new Error(errText(error));
}

async function toggle(table: "post_likes" | "post_bookmarks", postId: string, userId: string, on: boolean) {
  const sb = getSupabase();
  if (!sb) {
    patch(postId, (p) => table === "post_likes" ? { ...p, liked: on, likes: Math.max(0, p.likes + (on ? 1 : -1)) } : { ...p, saved: on });
    return;
  }
  const { error } = on
    ? await sb.from(table).upsert({ post_id: postId, user_id: userId }, { onConflict: "post_id,user_id", ignoreDuplicates: true })
    : await sb.from(table).delete().eq("post_id", postId).eq("user_id", userId);
  if (error) throw new Error(errText(error));
}
export const setLiked = (postId: string, userId: string, on: boolean) => toggle("post_likes", postId, userId, on);
export const setSaved = (postId: string, userId: string, on: boolean) => toggle("post_bookmarks", postId, userId, on);

export async function addComment(postId: string, me: PostAuthor, body: string): Promise<PostComment> {
  const clean = body.trim().slice(0, COMMENT_MAX);
  const sb = getSupabase();
  if (!sb) {
    const c: PostComment = { id: `c-${Date.now()}`, body: clean, createdAt: new Date().toISOString(), author: me };
    patch(postId, (p) => ({ ...p, comments: p.comments + 1, commentList: [...p.commentList, c] })); return c;
  }
  const { data, error } = await sb.from("post_comments").insert({ post_id: postId, user_id: me.id, body: clean }).select("id, created_at").single();
  if (error) throw new Error(errText(error));
  return { id: String((data as Row).id), body: clean, createdAt: String((data as Row).created_at), author: me };
}

export async function deleteComment(postId: string, id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) { patch(postId, (p) => ({ ...p, comments: Math.max(0, p.comments - 1), commentList: p.commentList.filter((c) => c.id !== id) })); return; }
  const { error } = await sb.from("post_comments").delete().eq("id", id);
  if (error) throw new Error(errText(error));
}

/** "3h", "2d", "Dec 4" */
export function ago(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
