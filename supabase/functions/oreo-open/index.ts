import { createClient } from "npm:@supabase/supabase-js@2";
import catalog from "./catalog.json" with { type: "json" };
import { draw, type Pack } from "./draw.ts";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, content-type, x-client-info",
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const token = req.headers.get("Authorization")?.replace(/^Bearer /, "");
  const user = token && (await db.auth.getUser(token)).data.user;
  if (
    !user ||
    !user.email_confirmed_at ||
    !user.email ||
    !(
      await db
        .from("oreo_invites")
        .select("email")
        .eq("email", user.email.toLowerCase())
        .maybeSingle()
    ).data
  )
    return new Response("Invite required", { status: 403, headers });
  const { id, n } = await req.json();
  const pack = catalog.find((p) => p.id === id) as Pack | undefined;
  if (!pack || ![1, 10].includes(n))
    return new Response("Invalid set", { status: 400, headers });
  const { data, error } = await db
    .from("oreo_pulls")
    .insert({ owner: user.id, pack: id, n, cards: draw(pack, n) })
    .select("id,pack,n,cards,created_at")
    .single();
  return Response.json(data, { headers, status: error ? 500 : 200 });
});
