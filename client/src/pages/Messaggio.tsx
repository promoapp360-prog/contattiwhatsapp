import { useEffect, useState } from "react";
import { api } from "../api";

type S = Record<string, string>;

export default function Messaggio() {
  const [s, setS] = useState<S | null>(null);
  const [saved, setSaved] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { api<S>("/api/settings").then(setS).catch((e) => setError(e.message)); }, []);
  if (!s) return <p className="text-sm text-slate-500">{error || "Caricamento…"}</p>;

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setS({ ...s, [k]: e.target.value }); setSaved(""); };
  const save = async () => {
    setError("");
    try {
      const { message, landingTitle, landingSubtitle, landingPoints, landingCta } = s;
      await api("/api/settings", { method: "PUT", json: { message, landingTitle, landingSubtitle, landingPoints, landingCta } });
      setSaved("Salvato ✔");
    } catch (e: any) { setError(e.message); }
  };
  const preview = s.message.replace(/\{nome\}/g, "Mario").replace(/\{link\}/g, `${s.publicUrl}/t/abc1234`);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="card space-y-3">
        <h2 className="text-base font-bold text-brand-navy">Messaggio WhatsApp</h2>
        <p className="text-sm text-slate-600">Scrivi <code className="rounded bg-slate-100 px-1">{"{nome}"}</code> dove vuoi il nome del contatto e <code className="rounded bg-slate-100 px-1">{"{link}"}</code> dove va il link personale alla landing. Se il nome non è disponibile, il saluto diventa semplicemente "Ciao". Per il grassetto su WhatsApp usa <code className="rounded bg-slate-100 px-1">*testo*</code>.</p>
        <textarea className="input min-h-[220px] font-sans" value={s.message} onChange={set("message")} />
        <div>
          <div className="label">Anteprima</div>
          <pre className="whitespace-pre-wrap rounded-xl bg-[#e7ffdb] p-3 font-sans text-sm">{preview}</pre>
        </div>
      </section>

      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold text-brand-navy">Landing della tessera</h2>
          <a href="/t/anteprima" target="_blank" rel="noopener" className="btn-ghost ml-auto">Vedi anteprima</a>
        </div>
        <label className="block"><span className="label">Titolo</span><input className="input" value={s.landingTitle} onChange={set("landingTitle")} /></label>
        <label className="block"><span className="label">Sottotitolo</span><textarea className="input min-h-[80px]" value={s.landingSubtitle} onChange={set("landingSubtitle")} /></label>
        <label className="block"><span className="label">Vantaggi (uno per riga)</span><textarea className="input min-h-[110px]" value={s.landingPoints} onChange={set("landingPoints")} /></label>
        <label className="block"><span className="label">Testo del pulsante</span><input className="input" value={s.landingCta} onChange={set("landingCta")} /></label>
        <p className="text-xs text-slate-500">Il pulsante porta alla pagina di registrazione indicata in Impostazioni ({s.registrationUrl}).</p>
      </section>

      <div className="flex items-center gap-3 lg:col-span-2">
        <button className="btn-primary px-6 py-3" onClick={save}>Salva</button>
        {saved && <span className="text-sm text-emerald-700">{saved}</span>}
        {error && <span className="text-sm text-rose-600">{error}</span>}
      </div>
    </div>
  );
}
