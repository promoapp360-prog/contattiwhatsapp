import express from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import path from "node:path";
import fs from "node:fs";
import { pool, refreshDefaultSettings } from "./db";
import { api } from "./routes";
import { landing } from "./landing";
import { ensureAdminPassword } from "./auth";

const app = express();
const isProd = process.env.NODE_ENV === "production";
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

if (!process.env.SESSION_SECRET && isProd) console.warn("ATTENZIONE: SESSION_SECRET non impostato");
const PgStore = connectPg(session);
app.use(session({
  store: new PgStore({ pool, tableName: "session", createTableIfMissing: true }),
  secret: process.env.SESSION_SECRET || "dev-secret-cambiami",
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: "lax", secure: "auto", maxAge: 30 * 24 * 3600 * 1000 },
}));

app.use("/api", api);
app.use(landing);

async function start() {
  await ensureAdminPassword();
  await refreshDefaultSettings();
  if (isProd) {
    const dir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "public");
    app.use(express.static(dir, { maxAge: "7d", index: false }));
    app.get("*", (_req, res) => res.sendFile(path.join(dir, "index.html")));
  } else {
    const { createServer } = await import("vite");
    const vite = await createServer({ configFile: path.resolve("vite.config.ts"), server: { middlewareMode: true, allowedHosts: true }, appType: "custom" });
    app.use(vite.middlewares);
    app.get("*", async (req, res, next) => {
      try {
        const html = await vite.transformIndexHtml(req.originalUrl, fs.readFileSync(path.resolve("client/index.html"), "utf8"));
        res.type("html").send(html);
      } catch (e) { next(e); }
    });
  }
  app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    if (err?.name === "ZodError") return res.status(400).json({ error: err.issues?.[0]?.message || "Dati non validi" });
    console.error(err);
    res.status(500).json({ error: "Errore interno, riprova" });
  });
  const port = Number(process.env.PORT) || 5000;
  app.listen(port, "0.0.0.0", () => console.log(`Inviti Dog's Planet attivo sulla porta ${port}`));
}

start().catch((e) => { console.error(e); process.exit(1); });
