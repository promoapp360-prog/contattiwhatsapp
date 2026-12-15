import { useState } from "react";

export default function Importa({ onImported }: { onImported: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ inserted: number; updated: number; skipped: number; error?: string } | null>(null);
  const [error, setError] = useState("");

  const send = async () => {
    if (!file) return;
    setBusy(true); setError(""); setResult(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/import", { method: "POST", body: fd, credentials: "same-origin" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Importazione non riuscita");
      setResult(data);
    } catch (e: any) { setError(e.message); }
    finally { setBusy(false); }
  };

  return (
    <section className="card max-w-2xl space-y-4">
      <h2 className="text-base font-bold text-brand-navy">Importa contatti</h2>
      <p className="text-sm text-slate-600">Carica il file Excel del CRM (<b>crm fulvio.xlsx</b>) oppure un CSV. Servono almeno le colonne <b>Telefono</b> e <b>Nome</b>; vengono lette anche Tipo, Cane / dettagli, Note, Stato, Ultima chat, Nome in rubrica e Nome WhatsApp.</p>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600">
        <li>I numeri già presenti vengono aggiornati senza perdere lo stato degli invii.</li>
        <li>I contatti segnati "Da rifiutare" entrano come <b>Esclusi</b>: non compaiono tra quelli da inviare.</li>
        <li>Puoi ricaricare il file quando vuoi, ad esempio dopo aver aggiornato il CRM.</li>
      </ul>
      <input type="file" accept=".xlsx,.csv" className="input" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button className="btn-primary px-6 py-3" disabled={!file || busy} onClick={send}>{busy ? "Importazione in corso…" : "Importa"}</button>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      {result && (
        <div className={`rounded-xl p-3 text-sm ${result.error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800"}`}>
          {result.error || <>Fatto: <b>{result.inserted}</b> nuovi, <b>{result.updated}</b> aggiornati{result.skipped ? <>, {result.skipped} righe senza un numero valido saltate</> : null}.</>}
          {!result.error && <div className="mt-2"><button className="btn-primary" onClick={onImported}>Vai ai contatti</button></div>}
        </div>
      )}
    </section>
  );
}
