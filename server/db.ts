import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { eq } from "drizzle-orm";
import * as schema from "../shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL mancante: attiva PostgreSQL nel progetto.");
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
export const db = drizzle(pool, { schema });

const { settings, DEFAULT_SETTINGS, LEGACY_DEFAULTS } = schema;

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db.select().from(settings);
  const out: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value;
  return out;
}

export async function setSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}

export async function getSetting(key: string): Promise<string | undefined> {
  const [r] = await db.select().from(settings).where(eq(settings.key, key));
  return r?.value;
}

/** Porta i testi ai nuovi valori predefiniti, ma solo se non sono stati modificati a mano dal pannello. */
export async function refreshDefaultSettings() {
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    const cur = await getSetting(k);
    const old = LEGACY_DEFAULTS[k as keyof typeof DEFAULT_SETTINGS] ?? [];
    if (cur === undefined || old.includes(cur)) await setSetting(k, v);
  }
}
