export const config = { runtime: "edge" };

const R = process.env.UPSTASH_REDIS_REST_URL;
const T = process.env.UPSTASH_REDIS_REST_TOKEN;

async function cmd(...a) {
  const r = await fetch(R, {
    method: "POST",
    headers: { Authorization: `Bearer ${T}`, "Content-Type": "application/json" },
    body: JSON.stringify(a)
  });
  return (await r.json()).result;
}

const norm = (v) => {
  const d = String(v || "").replace(/\D/g, "");
  return d.length >= 6 && d.length <= 15 ? d : null;
};

const out = (o, s = 200) =>
  new Response(JSON.stringify(o), {
    status: s,
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store" }
  });

export default async function handler(req) {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      }
    });
  }

  if (!R || !T) return out({ error: "store_non_configure" }, 503);

  const u = new URL(req.url);

  if (req.method === "GET") {
    const n = norm(u.searchParams.get("numero"));
    if (!n) return out({ error: "numero_invalide" }, 400);
    return out({ numero: n, total: Number(await cmd("GET", "mb:total:" + n)) || 0 });
  }

  if (req.method === "POST") {
    const b = await req.json().catch(() => ({}));
    const n = norm(b.numero);
    if (!n) return out({ error: "numero_invalide" }, 400);
    const total = Number(await cmd("INCR", "mb:total:" + n));
    await cmd("ZINCRBY", "mb:z", 1, n);
    await cmd("HSET", "mb:meta:" + n, "type", b.cible === "GRP" ? "GRP" : "NUM", "doctrine", String(b.doctrine || "inconnu"), "niveau", String(b.niveau || 1));
    return out({ numero: n, total });
  }

  return out({ error: "methode_non_supportee" }, 405);
    }
