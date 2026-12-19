import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import multer from "multer";
import { z } from "zod";
import { and, asc, desc, eq, gte, ilike, notInArray, or, sql, type SQL } from "drizzle-orm";
import { db, getSettings, setSetting } from "./db";
import { contacts, DEFAULT_SETTINGS, STATI, type Contact } from "../shared/schema";
import { requireAdmin, checkPassword, changePassword, MIN_PASSWORD } from "./auth";
import { formatPhone, greetingName } from "./phone";
import { importContacts } from "./import";

export function baseUrl(req: Request) {
  return (process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
}

/** Compone il messaggio personale: {nome} e {link}. */
export function composeMessage(template: string, c: Pick<Contact, "name" | "code">, base: string) {
  const nome = greetingName(c.name);
  return template
    .replace(/Ciao \{nome\}/g, nome ? `Ciao ${nome}` : "Ciao")
    .replace(/\{nome\}/g, nome)
    .replace(/\{link\}/g, `${base}/t/${c.code}`);
}

const waUrl = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

const wrap = (fn: (req: any, res: any) => Promise<unknown>) => (req: any, res: any, next: any) => fn(req, res).catch(next);

export const api = Router();

const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { error: "Troppi tentativi, riprova tra qualche minuto." } });

api.get("/health", (_req, res) => res.json({ ok: true }));

api.post("/login", loginLimiter, wrap(async (req, res) => {
  const { password } = z.object({ password: z.string().max(200) }).parse(req.body);
  if (!(await checkPassword(password))) return res.status(401).json({ error: "Password errata" });
  await new Promise<void>((ok, ko) => req.session.regenerate((e: unknown) => (e ? ko(e) : ok())));
  req.session.admin = true;
  res.json({ ok: true });
}));

api.post("/logout", (req, res) => req.session.destroy(() => res.json({ ok: true })));
api.get("/me", (req, res) => res.json({ admin: !!req.session.admin }));

api.use(requireAdmin);

api.post("/password", wrap(async (req, res) => {
  const { current, next } = z.object({ current: z.string(), next: z.string().min(MIN_PASSWORD, `La nuova password deve avere almeno ${MIN_PASSWORD} caratteri`).max(200) }).parse(req.body);
  if (!(await checkPassword(current))) return res.status(400).json({ error: "La password attuale non è corretta" });
  await changePassword(next);
  res.json({ ok: true });
}));

api.get("/settings", wrap(async (req, res) => {
  const s = await getSettings();
  const out: Record<string, string> = {};
  for (const k of Object.keys(DEFAULT_SETTINGS)) out[k] = s[k];
  res.json({ ...out, publicUrl: baseUrl(req) });
}));

api.put("/settings", wrap(async (req, res) => {
  const shape = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).map((k) => [k, z.string().max(4000).optional()]));
  const data = z.object(shape).parse(req.body) as Record<string, string | undefined>;
  if (data.registrationUrl !== undefined && !/^https?:\/\/\S+$/.test(data.registrationUrl)) return res.status(400).json({ error: "Il link della registrazione deve iniziare con https://" });
  if (data.message !== undefined && !data.message.includes("{link}")) return res.status(400).json({ error: "Il messaggio deve contenere {link}, altrimenti il contatto non riceve il link" });
  if (data.dailyLimit !== undefined && !/^\d{1,4}$/.test(data.dailyLimit)) return res.status(400).json({ error: "Il limite giornaliero deve essere un numero" });
  for (const [k, v] of Object.entries(data)) if (v !== undefined) await setSetting(k, v);
  res.json({ ok: true });
}));

function todayStartRome() {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const offset = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Rome", timeZoneName: "shortOffset" }).formatToParts(now).find((p) => p.type === "timeZoneName")?.value.replace("GMT", "") || "+1";
  const sign = offset.startsWith("-") ? "-" : "+";
  const [h, m = "0"] = offset.replace(/^[+-]/, "").split(":");
  return new Date(`${parts}T00:00:00${sign}${h.padStart(2, "0")}:${m.padStart(2, "0")}`);
}

api.get("/stats", wrap(async (_req, res) => {
  const byStatus = await db.select({ status: contacts.status, n: sql<number>`count(*)::int` }).from(contacts).groupBy(contacts.status);
  const byType = await db.select({ type: contacts.type, n: sql<number>`count(*)::int` }).from(contacts).groupBy(contacts.type).orderBy(desc(sql`count(*)`));
  const [{ n: sentToday }] = await db.select({ n: sql<number>`count(*)::int` }).from(contacts).where(gte(contacts.sentAt, todayStartRome()));
  const s = await getSettings();
  res.json({ byStatus: Object.fromEntries(byStatus.map((r) => [r.status, r.n])), byType, sentToday, dailyLimit: Number(s.dailyLimit) || 0 });
}));

const listQuery = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.string().max(100).optional(),
  status: z.enum(STATI).optional(),
  page: z.coerce.number().int().min(1).default(1),
  size: z.coerce.number().int().min(10).max(200).default(50),
});

function filters(q: z.infer<typeof listQuery>): SQL | undefined {
  const w: SQL[] = [];
  if (q.type) w.push(eq(contacts.type, q.type));
  if (q.status) w.push(eq(contacts.status, q.status));
  if (q.q) {
    const like = `%${q.q.replace(/[%_]/g, "")}%`;
    const digits = q.q.replace(/\D/g, "");
    const conds = [ilike(contacts.name, like), ilike(contacts.addressBookName, like), ilike(contacts.whatsappName, like), ilike(contacts.details, like), ilike(contacts.notes, like)];
    if (digits.length >= 3) conds.push(ilike(contacts.phone, `%${digits}%`));
    w.push(or(...conds)!);
  }
  return w.length ? and(...w) : undefined;
}

async function decorate(items: Contact[], req: Request) {
  const s = await getSettings();
  const base = baseUrl(req);
  return items.map((c) => {
    const message = composeMessage(s.message, c, base);
    return { ...c, phoneLabel: formatPhone(c.phone), message, waUrl: waUrl(c.phone, message) };
  });
}

api.get("/contacts", wrap(async (req, res) => {
  const q = listQuery.parse(req.query);
  const where = filters(q);
  const [{ total }] = await db.select({ total: sql<number>`count(*)::int` }).from(contacts).where(where);
  const rows = await db.select().from(contacts).where(where)
    .orderBy(sql`${contacts.lastChat} desc nulls last`, asc(contacts.id))
    .limit(q.size).offset((q.page - 1) * q.size);
  res.json({ total, page: q.page, size: q.size, items: await decorate(rows, req) });
}));

/** Il prossimo contatto "da inviare" che rispetta i filtri attuali. */
api.get("/contacts/next", wrap(async (req, res) => {
  const q = listQuery.parse({ ...req.query, status: "da_inviare" });
  const skip = String(req.query.skip || "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 500);
  const where = skip.length ? and(filters(q), notInArray(contacts.id, skip)) : filters(q);
  const [row] = await db.select().from(contacts).where(where)
    .orderBy(sql`${contacts.lastChat} desc nulls last`, asc(contacts.id)).limit(1);
  res.json({ item: row ? (await decorate([row], req))[0] : null });
}));

api.post("/contacts/:id/sent", wrap(async (req, res) => {
  const id = z.coerce.number().int().parse(req.params.id);
  const [c] = await db.update(contacts)
    .set({ status: sql`case when ${contacts.status} = 'da_inviare' then 'inviato' else ${contacts.status} end`, sentAt: sql`coalesce(${contacts.sentAt}, now())` })
    .where(eq(contacts.id, id)).returning();
  if (!c) return res.status(404).json({ error: "Contatto non trovato" });
  res.json(c);
}));

api.patch("/contacts/:id", wrap(async (req, res) => {
  const id = z.coerce.number().int().parse(req.params.id);
  const d = z.object({
    name: z.string().max(100).optional(),
    notes: z.string().max(2000).optional(),
    type: z.string().max(100).optional(),
    status: z.enum(STATI).optional(),
  }).parse(req.body);
  const set: Record<string, unknown> = { ...d };
  if (d.status === "da_inviare") Object.assign(set, { sentAt: null, openedAt: null, clickedAt: null, excludedAt: null });
  if (d.status === "escluso") set.excludedAt = new Date();
  if (d.status === "inviato") set.sentAt = sql`coalesce(${contacts.sentAt}, now())`;
  const [c] = await db.update(contacts).set(set).where(eq(contacts.id, id)).returning();
  if (!c) return res.status(404).json({ error: "Contatto non trovato" });
  res.json((await decorate([c], req))[0]);
}));

/** Esclude in blocco i contatti di un tipo che sono ancora "da inviare". Non cancella nulla e non tocca chi ha già ricevuto il messaggio. */
api.post("/contacts/exclude-type", wrap(async (req, res) => {
  const { type } = z.object({ type: z.string().min(1).max(100) }).parse(req.body);
  const rows = await db.update(contacts)
    .set({ status: "escluso", excludedAt: new Date() })
    .where(and(eq(contacts.type, type), eq(contacts.status, "da_inviare")))
    .returning({ id: contacts.id });
  res.json({ excluded: rows.length });
}));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
api.post("/import", upload.single("file"), wrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "Scegli un file .xlsx o .csv" });
  res.json(await importContacts(req.file.buffer, req.file.originalname));
}));

api.get("/export.csv", wrap(async (_req, res) => {
  const rows = await db.select().from(contacts).orderBy(asc(contacts.id));
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const fmt = (d: Date | null) => (d ? d.toLocaleString("it-IT", { timeZone: "Europe/Rome" }) : "");
  const head = ["Nome", "Telefono", "Tipo", "Dettagli", "Note", "Stato", "Inviato il", "Link aperto il", "Cliccato il", "Escluso il", "Nome in rubrica"];
  const lines = rows.map((c) => [c.name, formatPhone(c.phone), c.type, c.details, c.notes, c.status, fmt(c.sentAt), fmt(c.openedAt), fmt(c.clickedAt), fmt(c.excludedAt), c.addressBookName].map(esc).join(";"));
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", 'attachment; filename="contatti-dogsplanet.csv"');
  res.send("﻿" + [head.map(esc).join(";"), ...lines].join("\r\n"));
}));
