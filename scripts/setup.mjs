// One-time project setup: env files, dependencies, demo data. Safe to re-run.
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const server = path.join(root, 'server');
const client = path.join(root, 'client');
const marker = path.join(root, '.setup-done');
const skipSeed = process.argv.includes('--no-seed');
const force = process.argv.includes('--force');

const step = (msg) => console.log(`\n>> ${msg}`);
const run = (cmd, args, cwd) =>
  spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: true }).status === 0;

const major = Number(process.versions.node.split('.')[0]);
if (major < 18) {
  console.error(`Node.js 18 or newer is required (you have ${process.versions.node}). Get it at https://nodejs.org`);
  process.exit(1);
}

step('Creating environment files');
const serverEnv = path.join(server, '.env');
if (!fs.existsSync(serverEnv)) {
  let text = fs.readFileSync(path.join(server, '.env.example'), 'utf8');
  text = text.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString('hex')}`);
  fs.writeFileSync(serverEnv, text);
  console.log('   server/.env created with a random JWT secret');
} else {
  console.log('   server/.env already exists, kept as is');
}
const clientEnv = path.join(client, '.env');
if (!fs.existsSync(clientEnv)) {
  fs.writeFileSync(clientEnv, 'VITE_API_URL=http://localhost:5000/api/v1\n');
  console.log('   client/.env created');
} else {
  console.log('   client/.env already exists, kept as is');
}

for (const [name, dir] of [['server', server], ['client', client]]) {
  if (force || !fs.existsSync(path.join(dir, 'node_modules'))) {
    step(`Installing ${name} dependencies (a few minutes the first time)`);
    if (!run('npm', ['install', '--no-audit', '--no-fund'], dir)) {
      console.error(`npm install failed in ${name}. Check your internet connection and try again.`);
      process.exit(1);
    }
  } else {
    console.log(`\n>> ${name} dependencies already installed`);
  }
}

if (!skipSeed && (force || !fs.existsSync(marker))) {
  step('Loading demo data (the first run may download a built-in MongoDB, about 100 MB)');
  if (!run('npm', ['run', 'seed'], server)) {
    console.error('\nDemo data could not be loaded. The usual cause is no database:');
    console.error('  - install MongoDB Community and start it, or');
    console.error('  - put a MongoDB Atlas connection string in server/.env as MONGO_URI.');
    process.exit(1);
  }
  fs.writeFileSync(marker, new Date().toISOString());
} else if (skipSeed) {
  console.log('\n>> Skipping demo data (--no-seed)');
}

console.log('\nSetup complete. Start the app with: npm run dev');
