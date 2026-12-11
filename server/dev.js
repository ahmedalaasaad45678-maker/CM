import { spawn } from 'node:child_process';
import { createApp } from './index.js';

const apiPort = Number(process.env.API_PORT) || 3001;
const app = createApp();

const server = app.listen(apiPort, () => {
  console.log(`[API] running on http://localhost:${apiPort}`);
});

const vite = spawn(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['vite'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

function shutdown() {
  vite.kill();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
