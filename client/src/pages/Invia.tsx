import { useCallback, useEffect, useMemo, useState } from "react";
import { getWaMode, isAndroid, setWaMode, waLink, type WaMode } from "../wa";
import { api, STATI, STATO_COLOR, STATO_LABEL, fmtDate, fmtDateTime, type Contact, type Stato } from "../api";

type Stats = { byStatus: Partial<Record<Stato, number>>; byType: { type: string; n: number }[]; sentToday: number; dailyLimit: number };

function WaIcon() {
  return <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.8 14.2c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.4-.1-1-.3-1.7-.6-3-1.3-5-4.3-5.1-4.5-.2-.2-1.2-1.6-1.2-3s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.4Z" /></svg>;
}

export default function Invia() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState<Stato | "">("da_inviare");
  const [page, setPage] = useState(1);
  const [list, setList] = useState<{ total: number; items: Contact[] }>({ total: 0, items: [] });
  const [next, setNext] = useState<Contact | null>(null);
  const [skipped, setSkipped] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const size = 50;
  const [waMode, setWaModeState] = useState<WaMode>(getWaMode);
  const android = isAndroid();

  useEffect(() => { const t = setTimeout(() => { setQDebounced(q); setPage(1); }, 300); return () => clearTimeout(t); }, [q]);

  const params = useMemo(() => {
    const p = new URLSearchParams();
    if (qDebounced) p.set("q", qDebounced);
    if (type) p.set("type", type);
    return p;
  }, [qDebounced, type]);

  const loadStats = useCallback(() => api<Stats>("/api/stats").then(setStats).catch((e) => setError(e.message)), []);
  const loadList = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams(params);
    if (status) p.set("status", status);
    p.set("page", String(page)); p.set("size", String(size));
    try { setList(await api(`/api/contacts?${p}`)); setError(""); } catch (e: any) { setError(e.message); }
    finally { setLoading(false); }
  }, [params, status, page]);
  const loadNext = useCallback(async () => {
    const p = new URLSearchParams(params);
    if (skipped.length) p.set("skip", skipped.join(","));
    try { setNext((await api(`/api/contacts/next?${p}`)).item); } catch (e: any) { setError(e.message); }
  }, [params, skipped]);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => { loadList(); }, [loadList]);
  useEffect(() => { loadNext(); }, [loadNext]);

  const refreshAll = () => { loadStats(); loadList(); loadNext(); };

  const markSent = async (c: Contact) => {
    try { await api(`/api/contacts/${c.id}/sent`, { method: "POST" }); } catch (e: any) { setError(e.message); }
    refreshAll();
  };
  const update = async (c: Contact, body: Partial<Pick<Contact, "name" | "status" | "notes">>) => {
    try { await api(`/api/contacts/${c.id}`, { method: "PATCH", json: body }); refreshAll(); } catch (e: any) { setError(e.message); }
  };

  const excludeType = async () => {
    if (!type || !confirm(`Escludere i ${list.total} contatti "${type}" ancora da inviare?\n\nNon viene cancellato nessun dato e chi ha già ricevuto il messaggio non cambia. Questi contatti non verranno più proposti per l'invio.`)) return;
    try { await api("/api/contacts/exclude-type", { method: "POST", json: { type } }); setSkipped([]); refreshAll(); } catch (e: any) { setError(e.message); }
  };

  const total = stats ? Object.values(stats.byStatus).reduce((a, b) => a + (b || 0), 0) : 0;
  const overLimit = !!stats && stats.dailyLimit > 0 && stats.sentToday >= stats.dailyLimit;
  const pages = Math.max(1, Math.ceil(list.total / size));

  return (
    <div className="space-y-4">
      {error && <div className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {stats && (
        <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
          <div className="card p-3"><div className="label text-[10px] sm:text-xs">Contatti</div><div className="text-lg font-bold text-brand-navy sm:text-2xl">{total.toLocaleString("it-IT")}</div></div>
          {STATI.map((s) => (
            <button key={s} onClick={() => { setStatus(s); setPage(1); }} className={`card p-3 text-left ${status === s ? "ring-2 ring-brand-blue" : ""}`}>
              <div className="label truncate text-[10px] sm:text-xs">{STATO_LABEL[s]}</div>
              <div className="text-lg font-bold text-brand-ink sm:text-2xl">{(stats.byStatus[s] || 0).toLocaleString("it-IT")}</div>
            </button>
          ))}
        </div>
      )}

      {stats && total === 0 && (
        <div className="card text-sm text-slate-600">Non ci sono ancora contatti. Vai su <b>Importa</b> e carica il file Excel del CRM.</div>
      )}

      <div className="card grid gap-2 sm:grid-cols-[1fr_220px_200px]">
        <input className="input" placeholder="Cerca nome, telefono, cane, note…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input" value={type} onChange={(e) => { setType(e.target.value); setPage(1); setSkipped([]); }}>
          <option value="">Tutti i tipi</option>
          {stats?.byType.map((t) => <option key={t.type} value={t.type}>{t.type || "Senza tipo"} ({t.n})</option>)}
        </select>
        <select className="input" value={status} onChange={(e) => { setStatus(e.target.value as Stato | ""); setPage(1); }}>
          <option value="">Tutti gli stati</option>
          {STATI.map((s) => <option key={s} value={s}>{STATO_LABEL[s]}</option>)}
        </select>
        {type && status === "da_inviare" && list.total > 0 && (
          <button className="btn-ghost text-rose-600 sm:col-span-3" onClick={excludeType}>Escludi tutti i {list.total} «{type}» ancora da inviare</button>
        )}
      </div>

      {/* Invio rapido: un contatto alla volta */}
      <section className="card border-l-4 border-wa">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h2 className="text-base font-bold text-brand-navy">Invio rapido</h2>
          {stats && (
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${overLimit ? "bg-rose-100 text-rose-700" : "bg-brand-sky text-brand-ink"}`}>
              Inviati oggi: {stats.sentToday}{stats.dailyLimit ? ` / ${stats.dailyLimit} consigliati` : ""}
            </span>
          )}
          {skipped.length > 0 && <button className="text-xs text-slate-500 underline" onClick={() => setSkipped([])}>Ripristina {skipped.length} saltati</button>}
        </div>
        {overLimit && <p className="mb-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Hai raggiunto il limite giornaliero consigliato. Continuare oggi aumenta il rischio che WhatsApp blocchi il numero di Dog's Planet: meglio riprendere domani.</p>}
        {next ? (
          <div className="grid gap-3 md:grid-cols-[1fr_1.4fr]">
            <div>
              <div className="text-lg font-bold text-brand-ink">{next.name || next.whatsappName || "Senza nome"}</div>
              <div className="text-sm text-slate-600">{next.phoneLabel} · {next.type || "—"}</div>
              {next.details && <div className="mt-1 text-sm text-slate-500">{next.details}</div>}
              {next.notes && <div className="mt-1 text-xs text-amber-700">{next.notes}</div>}
              <div className="mt-3 flex flex-wrap gap-2">
                <a {...waLink(next.waUrl, waMode)} onClick={() => markSent(next)} className="btn-wa px-5 py-3 text-base"><WaIcon /> Apri WhatsApp e invia</a>
                <button className="btn-ghost" onClick={() => setSkipped((s) => [...s, next.id])}>Salta</button>
                <button className="btn-ghost text-rose-600" onClick={() => update(next, { status: "escluso" })}>Escludi</button>
              </div>
              <p className="mt-2 text-xs text-slate-500">WhatsApp si apre con il messaggio già scritto: premi invio e torna qui per il prossimo.</p>
              {android && (
                <label className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                  Su questo telefono apri con:
                  <select className="input !w-auto !py-1 text-xs" value={waMode} onChange={(e) => { const m = e.target.value as WaMode; setWaMode(m); setWaModeState(m); }}>
                    <option value="business">WhatsApp Business</option>
                    <option value="auto">Scelta di Android</option>
                  </select>
                </label>
              )}
            </div>
            <pre className="whitespace-pre-wrap rounded-xl bg-[#e7ffdb] p-3 font-sans text-sm text-slate-800">{next.message}</pre>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Nessun contatto da inviare con i filtri scelti. 🎉</p>
        )}
      </section>

      {/* Elenco */}
      <section className="card p-0">
        <div className="flex items-center justify-between px-4 py-3 text-sm text-slate-500">
          <span>{loading ? "Caricamento…" : `${list.total.toLocaleString("it-IT")} contatti`}</span>
          <span className="flex items-center gap-2">
            <button className="btn-ghost px-3 py-1" disabled={page <= 1} onClick={() => setPage(page - 1)}>‹</button>
            {page} / {pages}
            <button className="btn-ghost px-3 py-1" disabled={page >= pages} onClick={() => setPage(page + 1)}>›</button>
          </span>
        </div>
        <ul className="divide-y divide-slate-100">
          {list.items.map((c) => (
            <li key={c.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  {editing === c.id ? (
                    <input autoFocus className="input w-40 py-1" defaultValue={c.name}
                      onBlur={(e) => { setEditing(null); if (e.target.value !== c.name) update(c, { name: e.target.value }); }}
                      onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />
                  ) : (
                    <button className="font-semibold text-brand-ink hover:underline" title="Modifica il nome usato nel saluto" onClick={() => setEditing(c.id)}>{c.name || c.whatsappName || "Senza nome"}</button>
                  )}
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATO_COLOR[c.status]}`}>{STATO_LABEL[c.status]}</span>
                  <span className="text-xs text-slate-400">{c.type}</span>
                </div>
                <div className="text-sm text-slate-600">{c.phoneLabel}{c.details ? ` · ${c.details}` : ""}</div>
                <div className="text-xs text-slate-400">
                  {c.lastChat && <>Ultima chat {fmtDate(c.lastChat)} · </>}
                  {c.sentAt && <>Inviato {fmtDateTime(c.sentAt)} · </>}
                  {c.openedAt && <>Aperto {fmtDateTime(c.openedAt)} · </>}
                  {c.clickedAt && <>Cliccato {fmtDateTime(c.clickedAt)}</>}
                  {c.notes && <span className="text-amber-700"> {c.notes}</span>}
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                {c.status !== "escluso" && (
                  <a {...waLink(c.waUrl, waMode)} onClick={() => markSent(c)} className="btn-wa"><WaIcon /> {c.status === "da_inviare" ? "Invia" : "Reinvia"}</a>
                )}
                {c.status === "escluso" || c.status !== "da_inviare" ? (
                  <button className="btn-ghost" onClick={() => update(c, { status: "da_inviare" })}>Rimetti da inviare</button>
                ) : (
                  <button className="btn-ghost text-rose-600" onClick={() => update(c, { status: "escluso" })}>Escludi</button>
                )}
              </div>
            </li>
          ))}
          {!loading && list.items.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-500">Nessun contatto con questi filtri.</li>}
        </ul>
      </section>
    </div>
  );
}
