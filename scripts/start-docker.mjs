// npm run start:docker: builds the Docker image and runs it against Supabase on port 8080, the way Render runs it.
import { spawnSync } from "node:child_process";
import { requireSupabaseSettings } from "./env.mjs";
import { repositoryRoot, SUPABASE_SETTINGS } from "./servers.mjs";

const IMAGE = "accountable";
const PORT = "8080";

requireSupabaseSettings("npm run start:docker");

function run(args) {
  const result = spawnSync("docker", args, {
    cwd: repositoryRoot,
    stdio: "inherit",
    env: process.env,
  });
  if (result.error) {
    console.error(`Could not run Docker: ${result.error.message}`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run(["build", "--tag", IMAGE, "."]);
console.log(`Accountable is starting at http://localhost:${PORT}`);
// Each setting is passed by name, so Docker takes its value from this process, which read .env. Docker's own
// --env-file would keep any quotes around the values.
run([
  "run",
  "--rm",
  "--interactive",
  "--publish",
  `${PORT}:${PORT}`,
  "--env",
  `PORT=${PORT}`,
  ...SUPABASE_SETTINGS.flatMap((name) => ["--env", name]),
  IMAGE,
]);
