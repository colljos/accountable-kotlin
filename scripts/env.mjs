// Reads Accountable's Supabase settings from .env, and names any that are missing.
import { existsSync } from "node:fs";
import path from "node:path";
import { repositoryRoot, SUPABASE_SETTINGS } from "./servers.mjs";

/** Loads .env into process.env, if there is one, and stops with a message when any setting is missing. */
export function requireSupabaseSettings(command) {
  const envFile = path.join(repositoryRoot, ".env");
  if (existsSync(envFile)) process.loadEnvFile(envFile);
  const missing = SUPABASE_SETTINGS.filter(
    (name) => !process.env[name]?.trim(),
  );
  if (missing.length > 0) {
    console.error(
      `${command} needs ${missing.join(", ")} to connect to Supabase. ` +
        "Put them in .env, as .env.example shows. To try Accountable without Supabase, run npm run dev:local.",
    );
    process.exit(1);
  }
}
