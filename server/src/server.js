import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import { startMysterySpellExpiryWorker } from './services/mysterySpellService.js';

async function start() {
  await connectDb();
  startMysterySpellExpiryWorker();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Kryptostorage API listening on ${env.port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
