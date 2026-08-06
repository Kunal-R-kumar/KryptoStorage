import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';

async function start() {
  await connectDb();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`AudioLock Share API listening on ${env.port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
