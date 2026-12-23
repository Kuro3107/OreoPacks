import { createClient } from "@supabase/supabase-js";
import { draw, type Pack } from "../supabase/functions/oreo-open/draw.ts";
export type Pull = {
  id: string;
  pack: string;
  n: number;
  cards: string[];
  created_at: string;
};
export type Book = { pulls: Pull[]; stars: string[] };
const env = import.meta.env;
export const db =
  env.VITE_SUPABASE_URL && env.VITE_SUPABASE_PUBLISHABLE_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY)
    : null;
const key = "oreopacks.v1";
export async function load(uid: string): Promise<Book> {
  if (!db || !uid)
    return JSON.parse(localStorage.getItem(key) || '{"pulls":[],"stars":[]}');
  const invite = await db.from("oreo_invites").select("email").single();
  if (!invite.data)
    throw Error(
      "Cần lời mời để dùng album nhóm. Kiểm tra email hoặc đăng xuất.",
    );
  const pulls: Pull[] = [],
    stars: string[] = [];
  for (const table of ["pulls", "stars"]) {
    for (let start = 0; ; start += 500) {
      const { data, error } = await db
        .from("oreo_" + table)
        .select("*")
        .eq("owner", uid)
        .order(table === "pulls" ? "created_at" : "card", { ascending: false })
        .range(start, start + 499);
      if (error) throw error;
      if (table === "pulls") pulls.push(...data);
      else stars.push(...data.map((x) => x.card));
      if (data.length < 500) break;
    }
  }
  return { pulls, stars };
}
export async function openPack(uid: string, p: Pack, n: number, book: Book) {
  let entry: Pull;
  if (uid && db) {
    const { data, error } = await db.functions.invoke("oreo-open", {
      body: { id: p.id, n },
    });
    if (error || !data)
      throw Error(
        "Chưa xác nhận được kết quả. Tải lại lịch sử trước khi thử tiếp.",
      );
    entry = data;
  } else
    entry = {
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      pack: p.id,
      n,
      cards: draw(p, n),
    };
  const next = { ...book, pulls: [entry, ...book.pulls] };
  if (!uid) localStorage.setItem(key, JSON.stringify(next));
  return next;
}
export async function star(uid: string, card: string, book: Book) {
  const remove = book.stars.includes(card);
  if (uid && db) {
    const table = db.from("oreo_stars");
    const { error } = await (remove
      ? table.delete().match({ owner: uid, card })
      : table.insert({ owner: uid, card }));
    if (error) throw error;
  }
  const next = {
    ...book,
    stars: remove
      ? book.stars.filter((x) => x !== card)
      : [card, ...book.stars],
  };
  if (!uid) localStorage.setItem(key, JSON.stringify(next));
  return next;
}
