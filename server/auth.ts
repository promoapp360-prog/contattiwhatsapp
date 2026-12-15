import type { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { getSetting, setSetting } from "./db";

export const PASSWORD_KEY = "adminPasswordHash";
export const INITIAL_PASSWORD = "promoapp";
export const MIN_PASSWORD = 5;

declare module "express-session" {
  interface SessionData { admin?: boolean }
}

/** Crea la password iniziale "promoapp" se non ne esiste ancora una. */
export async function ensureAdminPassword() {
  if (!(await getSetting(PASSWORD_KEY))) await setSetting(PASSWORD_KEY, await bcrypt.hash(INITIAL_PASSWORD, 10));
}

export async function checkPassword(password: string) {
  const hash = await getSetting(PASSWORD_KEY);
  return !!hash && bcrypt.compare(password, hash);
}

export async function changePassword(password: string) {
  await setSetting(PASSWORD_KEY, await bcrypt.hash(password, 10));
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (req.session.admin) return next();
  res.status(401).json({ error: "Accesso richiesto" });
}
