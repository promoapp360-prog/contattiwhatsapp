// Prepara il database: password iniziale "promoapp" (si cambia dal pannello) e testi predefiniti.
import { ensureAdminPassword } from "../server/auth";
import { pool, getSetting, setSetting } from "../server/db";
import { DEFAULT_SETTINGS } from "../shared/schema";

await ensureAdminPassword();
for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) if ((await getSetting(k)) === undefined) await setSetting(k, v);
console.log("Seed completato. Accesso al pannello con la password iniziale: promoapp");
console.log("I contatti si caricano dal pannello (Importa) con il file Excel del CRM.");
await pool.end();
