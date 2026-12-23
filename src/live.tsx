import { useEffect, useState } from "react";
import type { Card } from "../supabase/functions/oreo-open/draw.ts";
const api = "https://api.tcgdex.net/v2/en/";
function useMetadata<T>(path: string, parse: (v: any) => T) {
  const [response, set] = useState<{ path: string; data: T | null }>();
  useEffect(() => {
    const abort = new AbortController();
    let current = true;
    const timer = setTimeout(() => abort.abort(), 9000);
    fetch(api + path, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((v) => {
        if (current) set({ path, data: parse(v) });
      })
      .catch(() => {
        if (current) set({ path, data: null });
      })
      .finally(() => clearTimeout(timer));
    return () => {
      current = false;
      clearTimeout(timer);
      abort.abort();
    };
  }, [path, parse]);
  return response?.path === path ? response.data : undefined;
}
function names(v: any) {
  if (!v.cards?.length) throw Error();
  return new Map<string, string>(
    v.cards.map((c: any) => [String(c.id), String(c.name)]),
  );
}
export function useNames(id: string) {
  return useMetadata("sets/" + encodeURIComponent(id), names);
}
function facts(v: any) {
  if (!v.id || !v.name) throw Error();
  return {
    card: [String(v.id), String(v.name), String(v.rarity || "—")] as Card,
    description: [v.category, v.hp && v.hp + " HP", v.illustrator]
      .filter(Boolean)
      .map(String)
      .join(" · "),
  };
}
export function useFacts(id: string) {
  return useMetadata("cards/" + encodeURIComponent(id), facts);
}
