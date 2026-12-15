import { useEffect, useState } from "react";
import { api } from "../api";

export default function Impostazioni() {
  const [s, setS] = useState<Record<string, string> | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [pw, setPw] = useState({ current: "", next: "" });
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  useEffect(() => { api("/api/settings").then(setS).catch((e) => setErr(e.message)); }, []);
  if (!s) return <p className="text-sm text-slate-500">{err || "Caricamento…"}</p>;

  const save = async () => {
    setMsg(""); setErr("");
    try { await api("/api/settings", { method: "PUT", json: { registrationUrl: s.registrationUrl, dailyLimit: s.dailyLimit } }); setMsg("Salvato ✔"); }
    catch (e: any) { setErr(e.message); }
  };
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault(); setPwMsg(""); setPwErr("");
    try { await api("/api/password", { method: "POST", json: pw }); setPw({ current: "", next: "" }); setPwMsg("Password cambiata ✔"); }
    catch (e: any) { setPwErr(e.message); }
  };

  return (
    <div className="grid max-w-4xl gap-4 md:grid-cols-2">
      <section className="card space-y-3">
        <h2 className="text-base font-bold text-brand-navy">Collegamenti e limiti</h2>
        <label className="block"><span className="label">Pagina di registrazione Dog's Planet</span>
          <input className="input" value={s.registrationUrl} onChange={(e) => setS({ ...s, registrationUrl: e.target.value })} /></label>
        <label className="block"><span className="label">Invii consigliati al giorno</span>
          <input className="input" inputMode="numeric" value={s.dailyLimit} onChange={(e) => setS({ ...s, dailyLimit: e.target.value.replace(/\D/g, "") })} /></label>
        <p className="text-xs text-slate-500">WhatsApp può bloccare un numero che scrive a troppe persone nuove in poco tempo, soprattutto se molti non hanno salvato il contatto. Meglio pochi invii al giorno, distribuiti.</p>
        <div className="flex items-center gap-3"><button className="btn-primary" onClick={save}>Salva</button>{msg && <span className="text-sm text-emerald-700">{msg}</span>}{err && <span className="text-sm text-rose-600">{err}</span>}</div>
        <div className="border-t pt-3 text-sm text-slate-600">
          Indirizzo dei link nei messaggi: <b className="break-all">{s.publicUrl}</b>
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="text-base font-bold text-brand-navy">Password di accesso</h2>
        <form onSubmit={changePw} className="space-y-3">
          <input type="password" className="input" placeholder="Password attuale" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <input type="password" className="input" placeholder="Nuova password (almeno 5 caratteri)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          <button className="btn-primary" disabled={!pw.current || pw.next.length < 5}>Cambia password</button>
          {pwMsg && <p className="text-sm text-emerald-700">{pwMsg}</p>}
          {pwErr && <p className="text-sm text-rose-600">{pwErr}</p>}
        </form>
        <div className="border-t pt-3">
          <a className="btn-ghost" href="/api/export.csv">Scarica l'elenco con gli esiti (CSV)</a>
        </div>
      </section>
    </div>
  );
}
