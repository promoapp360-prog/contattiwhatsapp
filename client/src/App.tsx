import { useEffect, useState } from "react";
import { api } from "./api";
import Login from "./pages/Login";
import Invia from "./pages/Invia";
import Messaggio from "./pages/Messaggio";
import Importa from "./pages/Importa";
import Impostazioni from "./pages/Impostazioni";

const TABS = [
  { id: "invia", label: "Contatti e invio" },
  { id: "messaggio", label: "Messaggio e landing" },
  { id: "importa", label: "Importa" },
  { id: "impostazioni", label: "Impostazioni" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function App() {
  const [admin, setAdmin] = useState<boolean | null>(null);
  const [tab, setTab] = useState<Tab>("invia");

  useEffect(() => { api("/api/me").then((r) => setAdmin(r.admin)).catch(() => setAdmin(false)); }, []);

  if (admin === null) return <div className="p-10 text-center text-slate-500">Caricamento…</div>;
  if (!admin) return <Login onDone={() => setAdmin(true)} />;

  const logout = async () => { await api("/api/logout", { method: "POST" }); setAdmin(false); };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3">
          <img src="/brand/logo.webp" alt="Dog's Planet" className="h-9 w-auto" />
          <div className="hidden text-sm font-semibold text-brand-ink sm:block">Inviti WhatsApp · Fidelity Card</div>
          <button onClick={logout} className="btn-ghost ml-auto">Esci</button>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${tab === t.id ? "bg-brand-navy text-white" : "text-brand-ink hover:bg-brand-sky"}`}>
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
        {tab === "invia" && <Invia />}
        {tab === "messaggio" && <Messaggio />}
        {tab === "importa" && <Importa onImported={() => setTab("invia")} />}
        {tab === "impostazioni" && <Impostazioni />}
      </main>
      <footer className="py-6 text-center text-xs text-slate-400">Realizzato da <a href="https://promoapp.it" target="_blank" rel="noopener" className="underline">PromoApp</a></footer>
    </div>
  );
}
