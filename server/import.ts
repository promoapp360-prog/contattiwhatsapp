import ExcelJS from "exceljs";
import { Readable } from "node:stream";
import { sql } from "drizzle-orm";
import { db } from "./db";
import { contacts } from "../shared/schema";
import { newCode, normalizePhone } from "./phone";

type Row = Record<string, unknown>;

const FIELDS: Record<string, string[]> = {
  name: ["nome"],
  phone: ["telefono", "numero", "cellulare", "phone"],
  type: ["tipo"],
  details: ["cane / dettagli", "cane", "dettagli"],
  notes: ["note"],
  status: ["stato"],
  lastChat: ["ultima chat"],
  addressBookName: ["nome in rubrica", "rubrica"],
  whatsappName: ["nome whatsapp"],
};

function cellText(v: unknown): unknown {
  if (v && typeof v === "object") {
    const o = v as any;
    if (o instanceof Date) return o;
    if ("result" in o) return o.result;
    if ("text" in o) return o.text;
    if (Array.isArray(o.richText)) return o.richText.map((t: any) => t.text).join("");
  }
  return v;
}

/** Lettura a flusso: regge anche i file con tabelle e formati che il lettore completo rifiuta. */
async function readXlsx(buf: Buffer): Promise<Row[]> {
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(Readable.from(buf), { worksheets: "emit", sharedStrings: "cache", hyperlinks: "ignore", styles: "ignore" } as any);
  const rows: Row[] = [];
  for await (const ws of reader as any) {
    let header: string[] | null = null;
    for await (const row of ws as any) {
      const values: unknown[] = Array.isArray(row.values) ? row.values : [];
      if (!header) { header = values.map((v) => String(cellText(v) ?? "").trim().toLowerCase()); continue; }
      const o: Row = {};
      values.forEach((v, i) => { if (header![i] && v !== undefined && v !== null) o[header![i]] = cellText(v); });
      if (Object.keys(o).length) rows.push(o);
    }
    break; // solo il primo foglio
  }
  return rows;
}

function readCsv(text: string): Row[] {
  text = text.replace(/^﻿/, "");
  const first = text.split(/\r?\n/, 1)[0] || "";
  const sep = (first.match(/;/g)?.length || 0) > (first.match(/,/g)?.length || 0) ? ";" : first.includes("\t") ? "\t" : ",";
  const out: string[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cur); cur = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cur); out.push(row); row = []; cur = "";
    } else cur += ch;
  }
  if (cur || row.length) { row.push(cur); out.push(row); }
  const header = (out.shift() || []).map((h) => h.trim().toLowerCase());
  return out.filter((r) => r.some((v) => v.trim())).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
}

const pick = (r: Row, field: string) => {
  for (const k of FIELDS[field]) if (r[k] !== undefined && r[k] !== null && String(r[k]).trim() !== "") return r[k];
  return undefined;
};
const str = (v: unknown, max = 500) => (v === undefined || v === null ? "" : String(v).trim().slice(0, max));

function toDate(v: unknown): string | null {
  if (v instanceof Date && !isNaN(+v)) return v.toISOString().slice(0, 10);
  if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + v * 86400000).toISOString().slice(0, 10); // data seriale Excel
  const s = str(v);
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return null;
}

export async function importContacts(buf: Buffer, filename: string) {
  const rows = /\.csv$|\.txt$/i.test(filename) ? readCsv(buf.toString("utf8")) : await readXlsx(buf);
  if (!rows.length) return { inserted: 0, updated: 0, skipped: 0, error: "Il file è vuoto o non ha la riga di intestazione" };
  if (!rows.some((r) => pick(r, "phone") !== undefined)) return { inserted: 0, updated: 0, skipped: rows.length, error: "Non trovo la colonna Telefono nel file" };

  const seen = new Map<string, typeof contacts.$inferInsert>();
  let skipped = 0;
  for (const r of rows) {
    const phone = normalizePhone(pick(r, "phone"));
    if (!phone) { skipped++; continue; }
    const refuse = /rifiut/i.test(str(pick(r, "status")));
    let notes = str(pick(r, "notes"), 2000);
    if (refuse && !/rifiut/i.test(notes)) notes = notes ? `${notes}, Da rifiutare` : "Da rifiutare";
    seen.set(phone, {
      phone,
      code: newCode(),
      name: str(pick(r, "name"), 100),
      type: str(pick(r, "type"), 100),
      details: str(pick(r, "details")),
      notes,
      addressBookName: str(pick(r, "addressBookName")),
      whatsappName: str(pick(r, "whatsappName")),
      lastChat: toDate(pick(r, "lastChat")),
      status: refuse ? "escluso" : "da_inviare",
      excludedAt: refuse ? new Date() : null,
    });
  }

  let inserted = 0, updated = 0;
  const all = [...seen.values()];
  for (let i = 0; i < all.length; i += 500) {
    const chunk = all.slice(i, i + 500);
    const res = await db.insert(contacts).values(chunk).onConflictDoUpdate({
      target: contacts.phone,
      // I contatti già presenti conservano stato, codice e storico invii.
      set: {
        name: sql`excluded.name`, type: sql`excluded.type`, details: sql`excluded.details`, notes: sql`excluded.notes`,
        addressBookName: sql`excluded.address_book_name`, whatsappName: sql`excluded.whatsapp_name`,
        lastChat: sql`coalesce(excluded.last_chat, ${contacts.lastChat})`,
      },
    }).returning({ isNew: sql<boolean>`(xmax = 0)` });
    for (const r of res) r.isNew ? inserted++ : updated++;
  }
  return { inserted, updated, skipped };
}
