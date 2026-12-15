// npm run dev: runs Accountable against Supabase, with the settings from .env.
import { requireSupabaseSettings } from "./env.mjs";
import { startServers } from "./servers.mjs";

requireSupabaseSettings("npm run dev");
startServers(process.env);
