import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function launch(name, cwd, args) {
  const proc = spawn(npmCmd, args, {
    cwd: path.join(rootDir, cwd),
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });

  proc.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] terminó con código ${code}`);
    }
  });

  return proc;
}

console.log('Iniciando Stackforge (Backend :4000 + Frontend :5173)...');
const backend = launch('backend', 'backend', ['start']);
const frontend = launch('frontend', 'frontend', ['run', 'dev']);

function shutdown() {
  backend.kill();
  frontend.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
