import crypto from "node:crypto";

/** Porta un numero in sole cifre con prefisso internazionale (default Italia). */
export function normalizePhone(raw: unknown): string | null {
  let s = String(raw ?? "").trim();
  if (!s) return null;
  s = s.replace(/^'/, "");
  const plus = s.startsWith("+") || s.startsWith("00");
  let d = s.replace(/\D/g, "");
  if (s.startsWith("00")) d = d.slice(2);
  if (!plus && d.length >= 9 && d.length <= 10 && d.startsWith("3")) d = "39" + d; // cellulare italiano senza prefisso
  if (d.length < 8 || d.length > 15) return null;
  return d;
}

export function formatPhone(d: string) {
  if (d.startsWith("39") && d.length >= 11) return `+39 ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
  return "+" + d;
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";
export function newCode(len = 7) {
  const bytes = crypto.randomBytes(len);
  let out = "";
  for (const b of bytes) out += ALPHABET[b % ALPHABET.length];
  return out;
}

/** Parole che in rubrica non sono nomi di persona (razze, appunti). */
const NOT_NAMES = new Set(["self", "selfie", "golden", "labrador", "maltese", "pacco", "rifiutare", "rifiuta", "bloccare", "consegne", "signora", "sig", "sigra", "signor", "cocker", "barboncino", "barboncina", "barbo", "husky", "ultima", "unghie", "unghiette", "chiwa", "meticcio", "meticcia", "volpino", "amstaff", "pastore", "lavatosa", "tosatura", "cliente", "info", "boh", "ah", "golden", "yorkshire", "weimaraner", "shitzu", "bassotto", "spinone", "terranova", "lupa", "cane", "gatto", "non", "mik", "prof", "avv", "comm", "p"]);

/** Primo nome "pulito" da usare nel saluto del messaggio. */
export function greetingName(name: string) {
  const first = (name || "").trim().split(/\s+/)[0] || "";
  if (!/^[\p{L}'’-]{2,}$/u.test(first) || NOT_NAMES.has(first.toLowerCase())) return "";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}
