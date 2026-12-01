// REAL_ESTATE -> "Real estate"
export function humanNiche(code = '') {
  const s = code.toLowerCase().replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export const isActive = (status) => status === 'QUEUED' || status === 'RUNNING';

export const STATUS_LABEL = {
  QUEUED: 'Queued',
  RUNNING: 'Running',
  COMPLETED: 'Completed',
  PARTIAL: 'Partial',
  FAILED: 'Failed',
  CANCELLED: 'Cancelled',
};

export const STATUS_TONE = {
  QUEUED: 'neutral',
  RUNNING: 'info',
  COMPLETED: 'ok',
  PARTIAL: 'warn',
  FAILED: 'danger',
  CANCELLED: 'neutral',
};

// Backend ke reject codes ka saaf English
export const REJECT_LABEL = {
  NO_WHATSAPP: 'No WhatsApp number found',
  WHATSAPP_NOT_CONFIRMED: 'WhatsApp number only probable',
  NO_WEBSITE: 'No website',
  HAS_WEBSITE: 'Already has a website',
  CHATBOT_NOT_ABSENT: 'Chatbot found, or not ruled out',
  NOT_MANUAL_WHATSAPP: 'WhatsApp is not manual',
  ALREADY_EXPORTED: 'Already exported before',
  INSPECT_ERROR: 'Website check failed',
};

export const STOP_LABEL = {
  EXHAUSTED: 'The selected cities ran out of businesses.',
  REQUEST_CAP: 'The search reached its request limit.',
  CANDIDATE_CAP: 'The search reached its limit on businesses to check.',
};

export function formatDate(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function formatUsd(n) {
  return `$${Number(n || 0).toFixed(2)}`;
}
