// Starts the backend and the frontend together, with the given environment, and stops both when either stops.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

/** The settings Accountable needs to use Supabase. */
export const SUPABASE_SETTINGS = [
  "DATABASE_URL",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
];

export function startServers(env) {
  const isWindows = process.platform === "win32";
  const child = spawn(
    "npx",
    [
      "concurrently",
      "--kill-others",
      "--names",
      "api,web",
      "--prefix-colors",
      "cyan,green",
      "npm:dev:backend",
      "npm:dev:frontend",
    ],
    // Windows can only start npx through the command shell.
    { cwd: repositoryRoot, stdio: "inherit", env, shell: isWindows },
  );

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
  child.on("error", (error) => {
    console.error(`Could not start Accountable: ${error.message}`);
    process.exit(1);
  });
  child.on("exit", (code, signal) => {
    process.exit(code ?? (signal ? 1 : 0));
  });
}
