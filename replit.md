# Inviti WhatsApp Dog's Planet – note per Replit

- App completa: Express + React (Vite) + PostgreSQL (Drizzle). Non riscrivere né ridisegnare.
- Avvio: Run → `npm run dev` (porta 5000, Vite dentro Express). Schema: `npm run db:push`. Seed: `npm run seed`.
- Secrets: `SESSION_SECRET` (obbligatorio), `PUBLIC_URL` (facoltativo).
- Deploy: Autoscale, build `npm run build`, run `npm run start`.
- I contatti non sono nel repository: si importano dal pannello (Importa). Non creare contatti finti.
- Accesso al pannello con sola password, iniziale `promoapp`, modificabile da Impostazioni.
- Per aggiornare dopo un nuovo push su GitHub: `git pull origin main`, `npm install`, `npm run db:push`, poi riavvia e ripubblica.
