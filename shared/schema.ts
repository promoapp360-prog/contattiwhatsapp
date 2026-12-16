import { pgTable, serial, text, varchar, timestamp, date, index } from "drizzle-orm/pg-core";

/** Stati di un contatto nel percorso di invito. */
export const STATI = ["da_inviare", "inviato", "aperto", "cliccato", "escluso"] as const;
export type Stato = (typeof STATI)[number];

export const STATO_LABEL: Record<Stato, string> = {
  da_inviare: "Da inviare",
  inviato: "Inviato",
  aperto: "Link aperto",
  cliccato: "Ha cliccato Registrati",
  escluso: "Escluso",
};

export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  /** Codice personale del link (/t/CODICE). */
  code: varchar("code", { length: 16 }).notNull().unique(),
  /** Solo cifre con prefisso internazionale, es. 393331234567. */
  phone: varchar("phone", { length: 20 }).notNull().unique(),
  name: text("name").notNull().default(""),
  type: text("type").notNull().default(""),
  details: text("details").notNull().default(""),
  notes: text("notes").notNull().default(""),
  addressBookName: text("address_book_name").notNull().default(""),
  whatsappName: text("whatsapp_name").notNull().default(""),
  lastChat: date("last_chat"),
  status: varchar("status", { length: 20 }).notNull().default("da_inviare"),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  openedAt: timestamp("opened_at", { withTimezone: true }),
  clickedAt: timestamp("clicked_at", { withTimezone: true }),
  excludedAt: timestamp("excluded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("contacts_status_idx").on(t.status), index("contacts_type_idx").on(t.type)]);

export const settings = pgTable("settings", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: text("value").notNull(),
});

export type Contact = typeof contacts.$inferSelect;

/** Impostazioni modificabili dal pannello (testi e link). */
export const DEFAULT_SETTINGS = {
  message:
    "Ciao {nome}! 🐶 Qui Dog's Planet. Finalmente è online il sito ufficiale, con tantissime novità. Iscriviti subito ed attiva la Tua Fidelity Card: Ti basta un minuto!\n\n👉 {link}",
  registrationUrl: "https://dogsplanet.it/registrazione",
  landingTitle: "Iscriviti a Dog's Planet, è gratis!",
  landingSubtitle: "Registrati in un minuto e scopri tutte le novità che abbiamo pensato per Te.",
  landingPoints: "Registrazione gratuita e veloce\nIl sito ufficiale di Dog's Planet, pieno di novità\nLa tua Fidelity Card si attiva subito\nPrenotazioni online in pochi secondi",
  landingCta: "Iscriviti gratis",
  dailyLimit: "40",
} as const;

// Testi predefiniti delle versioni precedenti: lo seed li sostituisce solo se non sono stati modificati a mano.
export const LEGACY_DEFAULTS: Partial<Record<keyof typeof DEFAULT_SETTINGS, string[]>> = {
  message: [
    "Ciao {nome}! 🐾 Sono Fulvio di Dog's Planet.\n\nTi abbiamo riservato la nostra *Fidelity Card GRATUITA* 🎁: registrati in un minuto e inizia subito ad accumulare punti e vantaggi per il tuo amico a quattro zampe 🐶\n\n👉 {link}\n\nA presto da Dog's Planet! 💙",
  ],
  landingTitle: ["La tua Fidelity Card Dog's Planet è gratis! 🎁"],
  landingSubtitle: ["Registrati in un minuto sul sito di Dog's Planet: la tessera digitale è subito tua, senza costi e senza impegno."],
  landingPoints: ["Registrazione gratuita e veloce\nTessera digitale sempre con te sul telefono\nPunti e vantaggi riservati ai clienti\nPrenotazioni online in pochi secondi"],
  landingCta: ["Registrati gratis e ricevi la tessera"],
};
export type SettingKey = keyof typeof DEFAULT_SETTINGS;
