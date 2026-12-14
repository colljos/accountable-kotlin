// PreToolUse hook for the reviewer subagent. It lets a Bash command through
// only when every command in it reads, and blocks the rest with exit code 2.
// It also exits 2 on any error of its own, so it fails closed.
// It makes no permission decision of its own, so the usual permissions still apply.
import { readFileSync } from "node:fs";

class Blocked extends Error {}

const READING_COMMANDS = new Set([
  "basename",
  "cat",
  "cd",
  "comm",
  "cut",
  "diff",
  "dirname",
  "echo",
  "egrep",
  "fgrep",
  "find",
  "git",
  "grep",
  "head",
  "jq",
  "ls",
  "nl",
  "printf",
  "pwd",
  "realpath",
  "rg",
  "sort",
  "stat",
  "tail",
  "tr",
  "true",
  "wc",
]);

const GIT_READS = new Set([
  "annotate",
  "blame",
  "branch",
  "cat-file",
  "describe",
  "diff",
  "diff-tree",
  "for-each-ref",
  "grep",
  "log",
  "ls-files",
  "ls-tree",
  "merge-base",
  "name-rev",
  "range-diff",
  "rev-list",
  "rev-parse",
  "shortlog",
  "show",
  "show-branch",
  "status",
]);

const GIT_BRANCH_LISTING = new Set([
  "--show-current",
  "-a",
  "--all",
  "-r",
  "--remotes",
  "-v",
  "-vv",
  "--verbose",
  "--list",
]);

const FIND_ACTIONS = new Set([
  "-delete",
  "-exec",
  "-execdir",
  "-ok",
  "-okdir",
  "-fls",
  "-fprint",
  "-fprint0",
  "-fprintf",
]);

const OPERATOR_CHARS = " \t\n;|&<>()";

// Splits a shell command into simple commands, each a list of words. Blocks
// anything that could run or write something it can't see: substitutions,
// subshells, here-documents and redirection to anything but /dev/null.
function splitCommands(source) {
  const commands = [[]];
  let word = "";
  let inWord = false;
  let i = 0;

  const endWord = () => {
    if (inWord) commands.at(-1).push(word);
    word = "";
    inWord = false;
  };
  const endCommand = () => {
    endWord();
    if (commands.at(-1).length > 0) commands.push([]);
  };
  const skipSpaces = () => {
    while (source[i] === " " || source[i] === "\t") i += 1;
  };
  const plainWord = () => {
    skipSpaces();
    const start = i;
    while (i < source.length && !OPERATOR_CHARS.includes(source[i])) i += 1;
    return source.slice(start, i);
  };
  const outputTarget = () => {
    if (source[i] === "&") {
      i += 1;
      if (!/^(\d+|-)$/.test(plainWord())) throw new Blocked("redirection");
      return;
    }
    if (source[i] === "(") throw new Blocked("process substitution");
    if (plainWord() !== "/dev/null") {
      throw new Blocked("writing to a file (only /dev/null is allowed)");
    }
  };
  const redirect = () => {
    if (source[i] === "<") {
      i += 1;
      if (source[i] === "<") throw new Blocked("here-documents");
      if (source[i] === "(") throw new Blocked("process substitution");
      if (source[i] === "&") i += 1;
      plainWord();
      return;
    }
    i += 1;
    if (source[i] === ">" || source[i] === "|") i += 1;
    outputTarget();
  };

  while (i < source.length) {
    const char = source[i];
    const next = source[i + 1];

    if (char === "`" || (char === "$" && next === "(")) {
      throw new Blocked("command substitution");
    }
    // In $'...' a backslash can escape a quote, so the shell would end the
    // string somewhere else than this splitter, and could hide a command from it.
    if (char === "$" && (next === "'" || next === '"')) {
      throw new Blocked("$'...' and $\"...\" quoting");
    }
    if (char === "'") {
      const close = source.indexOf("'", i + 1);
      if (close < 0) throw new Blocked("an unclosed quote");
      word += source.slice(i + 1, close);
      inWord = true;
      i = close + 1;
    } else if (char === '"') {
      inWord = true;
      i += 1;
      while (i < source.length && source[i] !== '"') {
        if (source[i] === "`" || (source[i] === "$" && source[i + 1] === "(")) {
          throw new Blocked("command substitution");
        }
        if (source[i] === "\\" && i + 1 < source.length) i += 1;
        word += source[i];
        i += 1;
      }
      if (i >= source.length) throw new Blocked("an unclosed quote");
      i += 1;
    } else if (char === "\\") {
      if (next !== "\n") {
        word += next ?? "";
        inWord = true;
      }
      i += 2;
    } else if (char === " " || char === "\t") {
      endWord();
      i += 1;
    } else if (char === "\n" || char === ";") {
      endCommand();
      i += 1;
    } else if (char === "|") {
      endCommand();
      i += next === "|" || next === "&" ? 2 : 1;
    } else if (char === "&") {
      if (next === ">") {
        endWord();
        i += 2;
        if (source[i] === ">") i += 1;
        outputTarget();
      } else {
        endCommand();
        i += next === "&" ? 2 : 1;
      }
    } else if (char === ">" || char === "<") {
      // A file descriptor written just before it, as in 2>/dev/null, isn't a word.
      if (/^\d+$/.test(word)) {
        word = "";
        inWord = false;
      } else {
        endWord();
      }
      redirect();
    } else if (char === "(" || char === ")") {
      throw new Blocked("subshells");
    } else if (char === "#" && !inWord) {
      while (i < source.length && source[i] !== "\n") i += 1;
    } else {
      word += char;
      inWord = true;
      i += 1;
    }
  }
  endWord();
  return commands.filter((command) => command.length > 0);
}

function checkGit(args) {
  let i = 0;
  while (args[i]?.startsWith("-")) {
    if (args[i] === "-C") i += 2;
    else if (["--no-pager", "-P", "--no-optional-locks"].includes(args[i]))
      i += 1;
    else throw new Blocked(`git option ${args[i]}`);
  }
  const subcommand = args[i];
  const rest = args.slice(i + 1);
  if (!GIT_READS.has(subcommand)) {
    throw new Blocked(`git ${subcommand ?? "with no subcommand"}`);
  }
  if (rest.some((arg) => /^--output(=|$)/.test(arg))) {
    throw new Blocked(`git ${subcommand} --output`);
  }
  if (
    subcommand === "grep" &&
    rest.some((arg) => /^--open-files-in-pager|^-[^-]*O/.test(arg))
  ) {
    throw new Blocked("git grep opening a pager");
  }
  if (
    subcommand === "branch" &&
    !rest.every((arg) => GIT_BRANCH_LISTING.has(arg))
  ) {
    throw new Blocked("git branch other than listing branches");
  }
}

function checkCommand([name, ...args]) {
  if (name.includes("=")) throw new Blocked("setting environment variables");
  if (!READING_COMMANDS.has(name)) throw new Blocked(name);
  if (name === "git") checkGit(args);
  if (name === "find" && args.some((arg) => FIND_ACTIONS.has(arg))) {
    throw new Blocked("find with an action that runs or writes something");
  }
  if (name === "sort" && args.some((arg) => /^--output|^-[^-]*o/.test(arg))) {
    throw new Blocked("sort writing to a file");
  }
  if (name === "rg" && args.some((arg) => /^--pre(=|$)/.test(arg))) {
    throw new Blocked("rg --pre");
  }
}

function blockReason(command) {
  if (/(^|[^A-Za-z0-9._-])\.env($|[^A-Za-z0-9._-])/m.test(command)) {
    return "commands that name .env";
  }
  try {
    splitCommands(command).forEach(checkCommand);
    return null;
  } catch (error) {
    if (error instanceof Blocked) return error.message;
    throw error;
  }
}

function decide() {
  let event;
  try {
    event = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return "the hook could not read the tool call";
  }
  const command = event?.tool_input?.command;
  if (typeof command !== "string") return "a tool call with no command";
  return blockReason(command);
}

// Claude Code blocks the call only on exit code 2. Any other failure lets the
// command run, so an unexpected error blocks it too.
let reason;
try {
  reason = decide();
} catch (error) {
  reason = `an error in the hook (${error?.message ?? error})`;
}
if (reason) {
  console.error(
    `Blocked: ${reason}. The reviewer only runs commands that read. ` +
      "Use Read, Grep and Glob, or git diff, log, show, status, grep and blame, " +
      "grep, rg, find, cat, head, tail, ls and wc, " +
      "redirecting output to /dev/null at most.",
  );
  process.exit(2);
}
