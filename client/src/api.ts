export async function api<T = any>(url: string, opts: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, ...rest } = opts;
  const res = await fetch(url, {
    credentials: "same-origin",
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...(rest.headers || {}) } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Errore, riprova") as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

export const STATI = ["da_inviare", "inviato", "aperto", "cliccato", "escluso"] as const;
export type Stato = (typeof STATI)[number];
export const STATO_LABEL: Record<Stato, string> = {
  da_inviare: "Da inviare",
  inviato: "Inviato",
  aperto: "Link aperto",
  cliccato: "Ha cliccato Registrati",
  escluso: "Escluso",
};
export const STATO_COLOR: Record<Stato, string> = {
  da_inviare: "bg-slate-100 text-slate-700",
  inviato: "bg-blue-100 text-blue-800",
  aperto: "bg-amber-100 text-amber-800",
  cliccato: "bg-emerald-100 text-emerald-800",
  escluso: "bg-rose-100 text-rose-700",
};

export type Contact = {
  id: number; code: string; phone: string; phoneLabel: string; name: string; type: string; details: string; notes: string;
  addressBookName: string; whatsappName: string; lastChat: string | null; status: Stato;
  sentAt: string | null; openedAt: string | null; clickedAt: string | null; message: string; waUrl: string;
};

export const fmtDate = (s: string | null) => (s ? new Date(s).toLocaleDateString("it-IT", { timeZone: "Europe/Rome" }) : "");
export const fmtDateTime = (s: string | null) => (s ? new Date(s).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
