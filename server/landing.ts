import { Router, type Request } from "express";
import { and, eq, inArray, ne, sql } from "drizzle-orm";
import { db, getSettings } from "./db";
import { contacts } from "../shared/schema";
import { baseUrl } from "./routes";
import { greetingName } from "./phone";

export const landing = Router();

/** Le anteprime dei link (WhatsApp, Facebook, bot) non contano come apertura. */
const isBot = (req: Request) => /whatsapp|facebookexternalhit|facebot|bot|crawler|spider|preview|slurp|curl|wget/i.test(req.get("user-agent") || "");

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function page(req: Request, s: Record<string, string>, body: string, title = s.landingTitle) {
  const base = baseUrl(req);
  return `<!doctype html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · Dog's Planet</title>
<meta name="robots" content="noindex">
<meta property="og:title" content="${esc(s.landingTitle)}"><meta property="og:description" content="${esc(s.landingSubtitle)}">
<meta property="og:image" content="${base}/brand/og-image.jpg"><meta property="og:type" content="website">
<link rel="icon" href="/brand/logo.png">
<style>
@font-face{font-family:Poppins;src:url(/brand/poppins-400.ttf);font-weight:400;font-display:swap}
@font-face{font-family:Poppins;src:url(/brand/poppins-600.ttf);font-weight:600;font-display:swap}
@font-face{font-family:Poppins;src:url(/brand/poppins-700.ttf);font-weight:700;font-display:swap}
*{box-sizing:border-box}body{margin:0;font-family:Poppins,system-ui,sans-serif;color:#0A2350;background:linear-gradient(180deg,#E6F7FF 0%,#fff 60%);min-height:100vh}
main{max-width:520px;margin:0 auto;padding:28px 20px 40px;text-align:center}
.logo{height:64px;width:auto}
.card{background:#fff;border-radius:24px;box-shadow:0 8px 30px -12px rgba(11,61,145,.25);padding:28px 22px;margin-top:18px}
.poppy{width:190px;max-width:60%;height:auto;margin:-8px auto 4px;display:block}
h1{font-size:26px;line-height:1.25;margin:6px 0 10px;color:#0B3D91}
p.sub{font-size:16px;line-height:1.55;margin:0 0 18px;color:#334}
ul{list-style:none;padding:0;margin:0 0 24px;text-align:left}
li{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-bottom:1px solid #eef3f8;font-size:15px}
li:last-child{border-bottom:0}li span{color:#00B6C8;font-weight:700;font-size:18px;line-height:1.2}
.cta{display:block;background:#0B3D91;color:#fff;text-decoration:none;font-weight:700;font-size:17px;padding:16px 18px;border-radius:999px;box-shadow:0 6px 18px -6px rgba(11,61,145,.6)}
.cta:active{transform:scale(.98)}.cta em{font-style:normal;color:#7fe8f2}
.small{font-size:12.5px;color:#667;margin-top:22px;line-height:1.5}.small a{color:#667}
footer{font-size:12px;color:#889;margin-top:26px}footer a{color:#889}
button.link{background:none;border:0;color:#667;text-decoration:underline;font:inherit;cursor:pointer;padding:0}
</style></head><body><main>
<img class="logo" src="/brand/logo.webp" alt="Dog's Planet">
${body}
<footer>Dog's Planet · Cernusco sul Naviglio<br>Realizzato da <a href="https://promoapp.it" target="_blank" rel="noopener">PromoApp</a></footer>
</main></body></html>`;
}

function offer(s: Record<string, string>, hello: string, ctaHref: string, stopHref: string | null) {
  const points = s.landingPoints.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
  const cta = esc(s.landingCta).replace(/\bgratis\b/i, (m) => `<em>${m}</em>`);
  return `<div class="card">
<img class="poppy" src="/brand/mascotte-fidelity.webp" alt="Poppy con la Fidelity Card">
${hello ? `<p class="sub" style="margin:0 0 4px;font-weight:600;color:#00B6C8">${esc(hello)}</p>` : ""}
<h1>${esc(s.landingTitle)}</h1>
<p class="sub">${esc(s.landingSubtitle)}</p>
<ul>${points.map((p) => `<li><span>✓</span>${esc(p)}</li>`).join("")}</ul>
<a class="cta" href="${ctaHref}">${cta}</a>
<p class="small">Ti porteremo sul sito ufficiale di Dog's Planet per completare la registrazione.</p>
${stopHref ? `<p class="small">Non vuoi più ricevere messaggi da noi? <a href="${stopHref}">Clicca qui</a>.</p>` : ""}
</div>`;
}

const RANK = sql`case ${contacts.status} when 'da_inviare' then 0 when 'inviato' then 1 when 'aperto' then 2 when 'cliccato' then 3 else 9 end`;

async function find(code: string) {
  if (!/^[a-z0-9]{4,16}$/.test(code)) return null;
  const [c] = await db.select().from(contacts).where(eq(contacts.code, code));
  return c ?? null;
}

/** Anteprima per Fulvio, senza tracciamento. */
landing.get("/t/anteprima", async (req, res, next) => {
  try {
    const s = await getSettings();
    res.send(page(req, s, offer(s, "Ciao Mario! 👋", s.registrationUrl, "#")));
  } catch (e) { next(e); }
});

landing.get("/t/:code", async (req, res, next) => {
  try {
    const s = await getSettings();
    const c = await find(req.params.code);
    if (!c) return res.send(page(req, s, offer(s, "", s.registrationUrl, null)));
    if (!isBot(req)) {
      await db.update(contacts).set({ status: sql`case when ${RANK} < 2 then 'aperto' else ${contacts.status} end`, openedAt: sql`coalesce(${contacts.openedAt}, now())` })
        .where(and(eq(contacts.id, c.id), ne(contacts.status, "escluso")));
    }
    const nome = greetingName(c.name);
    res.send(page(req, s, offer(s, nome ? `Ciao ${nome}! 👋` : "", `/t/${c.code}/vai`, `/t/${c.code}/stop`)));
  } catch (e) { next(e); }
});

landing.get("/t/:code/vai", async (req, res, next) => {
  try {
    const s = await getSettings();
    const c = await find(req.params.code);
    if (c && !isBot(req)) {
      await db.update(contacts).set({ status: sql`case when ${RANK} < 3 then 'cliccato' else ${contacts.status} end`, openedAt: sql`coalesce(${contacts.openedAt}, now())`, clickedAt: sql`coalesce(${contacts.clickedAt}, now())` })
        .where(and(eq(contacts.id, c.id), inArray(contacts.status, ["da_inviare", "inviato", "aperto", "cliccato"])));
    }
    res.redirect(302, s.registrationUrl);
  } catch (e) { next(e); }
});

landing.get("/t/:code/stop", async (req, res, next) => {
  try {
    const s = await getSettings();
    const c = await find(req.params.code);
    if (!c) return res.redirect("/t/x");
    res.send(page(req, s, `<div class="card"><h1>Non vuoi più ricevere messaggi?</h1>
<p class="sub">Confermando, Dog's Planet non ti scriverà più per questa iniziativa.</p>
<form method="post"><button class="cta" style="border:0;width:100%;cursor:pointer;font-family:inherit">Sì, non scrivetemi più</button></form>
<p class="small"><a href="/t/${c.code}">Torna indietro</a></p></div>`, "Non ricevere più messaggi"));
  } catch (e) { next(e); }
});

landing.post("/t/:code/stop", async (req, res, next) => {
  try {
    const s = await getSettings();
    const c = await find(req.params.code);
    if (c) await db.update(contacts).set({ status: "escluso", excludedAt: new Date() }).where(eq(contacts.id, c.id));
    res.send(page(req, s, `<div class="card"><h1>Fatto ✔</h1><p class="sub">Non riceverai più messaggi per questa iniziativa. Se cambi idea, puoi registrarti quando vuoi sul sito di Dog's Planet.</p></div>`, "Fatto"));
  } catch (e) { next(e); }
});
