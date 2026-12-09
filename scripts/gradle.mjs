// Runs the backend's Gradle wrapper with the given tasks, the same way on macOS, Linux and Windows.
// Usage: node scripts/gradle.mjs <task> [more tasks or options]
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'backend');
const isWindows = process.platform === 'win32';
const wrapper = isWindows ? 'gradlew.bat' : './gradlew';

const child = spawn(wrapper, ['--console=plain', ...process.argv.slice(2)], {
  cwd: backendDir,
  stdio: 'inherit',
  // Windows can only start .bat files through the command shell.
  shell: isWindows,
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}

child.on('error', (error) => {
  console.error(`Could not start Gradle: ${error.message}`);
  process.exit(1);
});

child.on('exit', (code, signal) => {
  process.exit(code ?? (signal ? 1 : 0));
});
