# Inviti WhatsApp · Dog's Planet

Piccola app per invitare i contatti WhatsApp di Dog's Planet a registrarsi gratis sul sito e ottenere la **Fidelity Card**.

## Cosa fa

- **Contatti**: elenco dei contatti importati dal CRM (file Excel o CSV), con ricerca e filtri per tipo e stato.
- **Invio rapido**: mostra un contatto alla volta. "Apri WhatsApp e invia" apre WhatsApp con il messaggio già scritto per quel numero: basta premere invio. Il contatto passa a *Inviato*.
- **Messaggio personale**: testo modificabile con `{nome}` (primo nome dal CRM) e `{link}` (link personale alla landing).
- **Landing della tessera** (`/t/CODICE`): pagina con logo, Poppy e vantaggi; il pulsante porta alla registrazione di Dog's Planet (di default `https://dogsplanet.it/registrazione`, dove la tessera viene creata in automatico).
- **Esiti**: per ogni contatto si vede quando è stato inviato, quando ha aperto il link e quando ha cliccato "Registrati". Le anteprime automatiche di WhatsApp non contano come apertura.
- **Non ricevere più messaggi**: dalla landing il contatto può chiedere di non essere più contattato; passa a *Escluso*.
- **Limite giornaliero consigliato** (default 40): avviso quando si supera, per ridurre il rischio di blocco del numero.
- **Esportazione CSV** con tutti gli esiti.

Accesso al pannello con la sola password. Password iniziale: `promoapp` (si cambia da Impostazioni, minimo 5 caratteri).

## Dati

I contatti **non sono nel repository** (il repository è pubblico): si caricano dal pannello, sezione **Importa**, con il file del CRM. Colonne lette: Nome, Telefono, Tipo, Cane / dettagli, Note, Stato, Ultima chat, Nome in rubrica, Nome WhatsApp. Ricaricare il file aggiorna i dati senza perdere gli esiti degli invii. Chi è segnato "Da rifiutare" entra come escluso.

## Secrets

| Nome | A cosa serve |
| --- | --- |
| `DATABASE_URL` | Database PostgreSQL (impostato in automatico) |
| `SESSION_SECRET` | Stringa casuale lunga per le sessioni di accesso |
| `PUBLIC_URL` | Facoltativo. Indirizzo pubblico usato nei link dei messaggi; se manca si usa l'indirizzo da cui si apre il pannello |

## Comandi

```bash
npm install
npm run db:push   # crea le tabelle
npm run seed      # password iniziale e testi predefiniti
npm run dev       # sviluppo, porta 5000
npm run build && npm start   # produzione
```

## Pubblicazione

Deploy **Autoscale** (build `npm run build`, run `npm run start`): l'app si accende quando qualcuno la usa o apre un link, quindi costa poco.
Importante: Fulvio deve usare il pannello dall'**indirizzo pubblicato**, così i link nei messaggi puntano all'app sempre raggiungibile.

Realizzato da [PromoApp](https://promoapp.it).
