import { env } from '../config/env.js';

const emailJsEndpoint = 'https://api.emailjs.com/api/v1.0/email/send';
const mongoErrorPattern = /\bmongo(?:db)?[a-z]*\b|\bmongoose\b/i;
const youtubeErrorPattern = /\byoutube\b|youtube\.com|googleapis\.com\/youtube|oauth2\.googleapis\.com/i;

function toError(error) {
  if (error instanceof Error) return error;
  let message;
  try {
    message = typeof error === 'string' ? error : JSON.stringify(error);
  } catch {
    message = String(error);
  }
  return new Error(message || 'Unknown backend error');
}

export function classifyBackendError(error, context = '') {
  const reportedError = toError(error);
  const evidence = `${reportedError.name}\n${reportedError.message}\n${reportedError.stack || ''}\n${context}`;
  if (mongoErrorPattern.test(evidence)) return 'MongoDB';
  if (youtubeErrorPattern.test(evidence)) return 'YouTube';
  return null;
}

export async function notifyBackendError({ error, context, statusCode = 500 }) {
  if (!env.emailJs.enabled) return false;

  const reportedError = toError(error);
  const category = classifyBackendError(reportedError, context);
  if (env.emailJs.mongoYoutubeOnly ? !category : statusCode < 500) return false;

  const timestamp = new Date().toISOString();
  const message = [
    `Category: ${category || 'Backend'}`,
    `Environment: ${env.nodeEnv}`,
    `Time: ${timestamp}`,
    `Context: ${context}`,
    `Error: ${reportedError.name}: ${reportedError.message}`,
    reportedError.stack ? `Stack:\n${reportedError.stack.slice(0, 12000)}` : ''
  ].filter(Boolean).join('\n\n');

  const response = await fetch(emailJsEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      service_id: env.emailJs.serviceId,
      template_id: env.emailJs.templateId,
      user_id: env.emailJs.publicKey,
      accessToken: env.emailJs.privateKey,
      template_params: {
        to_email: env.emailJs.recipient,
        subject: `[Kryptostorage] ${category || 'Backend'} error: ${reportedError.name}`,
        message,
        category: category || 'Backend',
        error_name: reportedError.name,
        error_message: reportedError.message.slice(0, 2000),
        error_stack: reportedError.stack?.slice(0, 12000) || 'No stack trace available',
        environment: env.nodeEnv,
        timestamp,
        context
      }
    })
  });

  if (!response.ok) {
    throw new Error(`EmailJS error alert request failed with status ${response.status}`);
  }
  return true;
}
