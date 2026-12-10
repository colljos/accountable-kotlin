import { readFileSync } from "node:fs";

let event;
try {
  event = JSON.parse(readFileSync(0, "utf8"));
} catch {
  console.error("Could not inspect the Junie tool input.");
  process.exit(2);
}

const toolName = String(event.tool_name ?? "").toLowerCase();
const toolInput = event.tool_input ?? {};

function isEnvPath(value) {
  const path = value
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .replaceAll("\\", "/");
  return path.split(/[?#]/, 1)[0].split("/").filter(Boolean).at(-1) === ".env";
}

function patchTargetsEnv(patch) {
  const fileHeaders = [
    /^\s*\*\*\*\s+(?:Update|Add|Delete)\s+File:\s*(.*?)\s*$/gm,
    /^\s*(?:\+\+\+|---)\s+(?:[ab]\/)?(\S+)(?:\s+.*)?$/gm,
  ];
  return fileHeaders.some((header) =>
    [...patch.matchAll(header)].some((match) => isEnvPath(match[1])),
  );
}

function targetsEnv(value, key = "") {
  if (typeof value === "string") {
    if (/(?:file|path|target|filename)/i.test(key) && isEnvPath(value))
      return true;
    return /patch/i.test(key) && patchTargetsEnv(value);
  }
  if (Array.isArray(value))
    return value.some((entry) => targetsEnv(entry, key));
  if (value && typeof value === "object") {
    return Object.entries(value).some(([childKey, child]) =>
      targetsEnv(child, childKey),
    );
  }
  return false;
}

function shellMentionsEnv(value, key = "") {
  if (typeof value === "string") {
    return (
      /(?:command|cmd)/i.test(key) &&
      /(^|[^A-Za-z0-9._-])\.env($|[^A-Za-z0-9._-])/m.test(value)
    );
  }
  if (Array.isArray(value))
    return value.some((entry) => shellMentionsEnv(entry, key));
  if (value && typeof value === "object") {
    return Object.entries(value).some(([childKey, child]) =>
      shellMentionsEnv(child, childKey),
    );
  }
  return false;
}

const blocked =
  toolName === "bash"
    ? shellMentionsEnv(toolInput)
    : ["edit", "write", "apply_patch"].includes(toolName) &&
      targetsEnv(toolInput);

if (blocked) {
  const reason =
    toolName === "bash"
      ? "Bash commands that reference .env are blocked by repository policy."
      : "Editing .env is blocked by repository policy.";
  process.stdout.write(`${JSON.stringify({ decision: "block", reason })}\n`);
} else {
  process.stdout.write(`${JSON.stringify({ decision: "allow" })}\n`);
}
