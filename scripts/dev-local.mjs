// npm run dev:local: runs Accountable in local test mode, on a local H2 database with a made-up test user.
// It never reads .env, and leaves out any Supabase settings the shell has, so it cannot reach Supabase.
import { startServers, SUPABASE_SETTINGS } from "./servers.mjs";

const env = { ...process.env, SPRING_PROFILES_ACTIVE: "local" };
for (const name of SUPABASE_SETTINGS) delete env[name];

console.log(
  "Local test mode: sign in as test.user@example.com with the password accountable-test.",
);
startServers(env);
