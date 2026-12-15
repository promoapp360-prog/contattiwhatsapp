import { useState } from "react";
import { api } from "../api";

export default function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { await api("/api/login", { method: "POST", json: { password } }); onDone(); }
    catch (err: any) { setError(err.message); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-brand-sky to-white p-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6 text-center">
        <img src="/brand/logo.webp" alt="Dog's Planet" className="mx-auto h-16 w-auto" />
        <div>
          <h1 className="text-lg font-bold text-brand-navy">Inviti WhatsApp</h1>
          <p className="text-sm text-slate-500">Inserisci la password per entrare</p>
        </div>
        <input type="password" autoFocus className="input text-center" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className="btn-primary w-full py-3" disabled={busy || !password}>{busy ? "Accesso…" : "Entra"}</button>
      </form>
    </div>
  );
}
