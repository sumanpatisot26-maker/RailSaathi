import { spawn } from 'node:child_process';

const children = [];

function startProcess(name, args) {
  const proc = spawn('npm', args, {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  proc.on('exit', (code) => {
    if (code !== null && code !== 0) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  children.push(proc);
  return proc;
}

startProcess('server', ['--prefix', 'server', 'run', 'dev']);
startProcess('client', ['--prefix', 'client', 'run', 'dev']);

function shutdown() {
  for (const child of children) {
    if (!child.killed) {
      child.kill('SIGINT');
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
