# Prompt per l'Agent (import del repository)

Importa il repository https://github.com/promoapp360-prog/contattiwhatsapp (branch `main`). L'app è già completa e testata: **non riscriverla, non ridisegnarla e non cambiare dipendenze o struttura.**

Fai solo questo:
1. Installa le dipendenze con `npm install`.
2. Attiva il database PostgreSQL del progetto (`DATABASE_URL`).
3. Imposta nei Secrets `SESSION_SECRET` con il valore che ti fornisco. `PUBLIC_URL` è facoltativo: lascialo vuoto.
4. Esegui `npm run db:push` e poi `npm run seed`.
5. Avvia con il pulsante Run (`npm run dev`, porta 5000) e verifica che `/api/health` risponda `{"ok":true}` e che la pagina di accesso si apra.
6. Pubblica con Deploy **Autoscale**: build `npm run build`, run `npm run start` (già configurati in `.replit`).

Non caricare contatti di esempio: i contatti veri si importano dal pannello, sezione Importa. Non collegare altri servizi.
