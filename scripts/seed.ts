// Prepara il database: password iniziale "promoapp" (si cambia dal pannello) e testi predefiniti.
import { ensureAdminPassword } from "../server/auth";
import { pool, getSetting, setSetting } from "../server/db";
import { DEFAULT_SETTINGS, LEGACY_DEFAULTS } from "../shared/schema";

await ensureAdminPassword();
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
  const cur = await getSetting(k);
  const old = LEGACY_DEFAULTS[k as keyof typeof DEFAULT_SETTINGS] ?? [];
  if (cur === undefined || old.includes(cur)) await setSetting(k, v);
}
console.log("Seed completato. Accesso al pannello con la password iniziale: promoapp");
console.log("I contatti si caricano dal pannello (Importa) con il file Excel del CRM.");
await pool.end();
