import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./shared/schema.ts",
  dbCredentials: { url: process.env.DATABASE_URL! },
  // La tabella "session" è gestita dal login: drizzle non la tocca.
  tablesFilter: ["contacts", "settings"],
});
