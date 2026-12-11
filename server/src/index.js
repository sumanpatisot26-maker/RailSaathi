import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';

async function start() {
  await connectDatabase();
  const host = process.env.HOST || '0.0.0.0';
  app.listen(env.port, host, () => {
    console.log(
      `[server] RailSaathi API listening on http://localhost:${env.port} (network: http://${host}:${env.port})`
    );
  });
}

start().catch((err) => {
  console.error('[server] Failed to start:', err);
  process.exit(1);
});
