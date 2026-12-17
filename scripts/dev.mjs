// Starts the API (port 5000) and the website (port 5173) together. Runs setup first if needed.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

if (!fs.existsSync(path.join(root, '.setup-done'))) {
  const res = spawnSync(process.execPath, [path.join(root, 'scripts', 'setup.mjs')], { stdio: 'inherit' });
  if (res.status !== 0) process.exit(res.status || 1);
}

const children = [];
const start = (label, color, cwd) => {
  const child = spawn('npm', ['run', 'dev'], { cwd, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const tag = `\x1b[${color}m[${label}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (buf) =>
      String(buf).split(/\r?\n/).filter(Boolean).forEach((line) => out.write(`${tag}${line}\n`))
    );
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    console.log(`${tag}stopped (code ${code})`);
    stopAll();
  });
  children.push(child);
};

let stopping = false;
const stopAll = () => {
  if (stopping) return;
  stopping = true;
  for (const c of children) {
    try {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(c.pid), '/T', '/F']);
      else c.kill('SIGTERM');
    } catch {
      /* already stopped */
    }
  }
  setTimeout(() => process.exit(0), 400);
};
process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);

console.log('\nStarting PawConnect...');
console.log('  Website: http://localhost:5173');
console.log('  API:     http://localhost:5000/api/v1/health');
console.log('  Press Ctrl+C to stop both.\n');
start('server', '36', path.join(root, 'server'));
start('client', '35', path.join(root, 'client'));
