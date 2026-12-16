// Prepara il database: password iniziale "promoapp" (si cambia dal pannello) e testi predefiniti.
import { ensureAdminPassword } from "../server/auth";
import { pool, refreshDefaultSettings } from "../server/db";

await ensureAdminPassword();
await refreshDefaultSettings();
console.log("Seed completato. Accesso al pannello con la password iniziale: promoapp");
console.log("I contatti si caricano dal pannello (Importa) con il file Excel del CRM.");
await pool.end();
