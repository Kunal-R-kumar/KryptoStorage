import { createApp } from './app.js';
import { connectDb } from './config/db.js';
import { env } from './config/env.js';
import { startMysterySpellExpiryWorker } from './services/mysterySpellService.js';
import { notifyBackendError } from './services/errorNotificationService.js';

let fatalErrorReported = false;

function reportFatalError(context, reason) {
  if (fatalErrorReported) return;
  fatalErrorReported = true;

  const error = reason instanceof Error ? reason : new Error(String(reason));
  console.error(`Fatal backend error (${context})`, error);
  notifyBackendError({ error, context })
    .catch((notificationError) => {
      console.error('EmailJS fatal error alert failed', notificationError.message);
    })
    .finally(() => process.exit(1));
}

async function start() {
  if (!env.emailJs.enabled) {
    console.warn('EmailJS backend error alerts are disabled; configure the EMAILJS_* and ERROR_ALERT_TO_EMAIL environment variables to enable them.');
  }
  await connectDb();
  startMysterySpellExpiryWorker();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Kryptostorage API listening on ${env.port}`);
  });
}

process.on('uncaughtException', (error) => reportFatalError('uncaught exception', error));
process.on('unhandledRejection', (reason) => reportFatalError('unhandled promise rejection', reason));

start().catch((error) => reportFatalError('startup failure', error));
