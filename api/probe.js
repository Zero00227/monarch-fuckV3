export const config = { runtime: "edge" };

const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36";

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
  const n = norm(new URL(req.url).searchParams.get("numero"));
  if (!n) return out({ error: "numero_invalide" }, 400);

  const t0 = Date.now();
  let registered = null;
  let note = "indetermine";

  try {
    const r = await fetch("https://wa.me/" + n, {
      redirect: "manual",
      headers: { "User-Agent": UA, "Accept-Language": "fr,en;q=0.8" },
      signal: AbortSignal.timeout(6000)
    });

    if (r.status >= 300 && r.status < 400) { registered = true; note = "redirection"; }
    else if (r.status === 200) {
      const h = (await r.text()).toLowerCase();
      if (h.includes("invalid") || h.includes("not on whatsapp")) { registered = false; note = "invalide"; }
      else if (h.includes("continue to chat")) { registered = true; note = "page_contact"; }
    } else if (r.status === 404) { registered = false; note = "introuvable"; }
  } catch (e) {
    note = e?.name === "TimeoutError" ? "delai" : "reseau";
  }

  return out({ numero: n, registered, note, ms: Date.now() - t0 });
}
