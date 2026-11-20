import { ErrorCode } from '@wacrm/shared';
import { ApiError } from './api';

/**
 * Stable API error codes in plain words, with what to do about it. The one place wording lives:
 * screens call describeError() instead of printing err.message, so the same failure reads the same
 * everywhere. Codes not listed fall back to the API's own message.
 */
const MESSAGES: Partial<Record<ErrorCode, { text: string; fix?: string }>> = {
  UNAUTHENTICATED: { text: 'Your session has ended.', fix: 'Log in again to continue.' },
  FORBIDDEN: {
    text: 'Your role cannot do this.',
    fix: 'Ask an owner or admin of this workspace.',
  },
  RATE_LIMITED: { text: 'Too many requests.', fix: 'Wait a minute and try again.' },
  NOT_FOUND: {
    text: 'This no longer exists.',
    fix: 'It may have been deleted. Go back and refresh.',
  },
  INVALID_CREDENTIALS: { text: 'The email or password is not right.' },
  ACCOUNT_DISABLED: { text: 'This account is disabled.', fix: 'Contact your workspace owner.' },
  EMAIL_TAKEN: { text: 'An account with this email already exists.', fix: 'Log in instead.' },
  MFA_INVALID: { text: 'That code did not work.', fix: 'Enter the current 6-digit code.' },
  WINDOW_CLOSED: {
    text: 'The 24-hour window is closed.',
    fix: 'Send an approved template to start the conversation again.',
  },
  NUMBER_NOT_CONNECTED: {
    text: 'This WhatsApp number is not connected.',
    fix: 'Reconnect it in Settings > WhatsApp.',
  },
  TEMPLATE_NOT_SENDABLE: {
    text: 'This template cannot be sent.',
    fix: 'Check that it is approved.',
  },
  CONTACT_NOT_OPTED_IN: {
    text: 'This contact has not agreed to marketing messages.',
    fix: 'Record their consent, or send a utility template.',
  },
  INVALID_PHONE: { text: 'That phone number is not valid.', fix: 'Include the country code.' },
  CONTACT_EXISTS: { text: 'A contact with this number already exists.' },
  CONTACT_ERASED: {
    text: 'This person asked to be erased.',
    fix: 'They cannot be added again.',
  },
  INSUFFICIENT_BALANCE: {
    text: 'The wallet balance is too low for this.',
    fix: 'Add funds on the Wallet page. Free replies still work.',
  },
  RATE_NOT_CONFIGURED: {
    text: 'No price is set for this message.',
    fix: 'Contact support so a rate can be added.',
  },
  PLAN_LIMIT_REACHED: {
    text: 'Your plan limit is reached.',
    fix: 'Upgrade the plan in Settings > Billing.',
  },
  PLAN_FEATURE_UNAVAILABLE: {
    text: 'This is not included in your plan.',
    fix: 'Upgrade the plan in Settings > Billing.',
  },
  ORG_SUSPENDED: {
    text: 'This workspace is suspended.',
    fix: 'Contact whoever manages your account.',
  },
  MANAGED_BY_PARTNER: {
    text: 'Your partner manages billing for this workspace.',
    fix: 'Ask them to change the plan or add funds.',
  },
  LAST_OWNER: { text: 'A workspace needs at least one owner.' },
  WHATSAPP_ALREADY_CONNECTED: {
    text: 'This number is connected to another workspace.',
    fix: 'Disconnect it there first.',
  },
  AI_NOT_AVAILABLE: {
    text: 'The AI assistant is not turned on.',
    fix: 'Turn it on in Settings > AI assistant.',
  },
};

export interface ErrorDescription {
  /** What happened. */
  title: string;
  /** What to do about it, when known. */
  fix?: string;
  code?: ErrorCode;
  status?: number;
}

export function describeError(err: unknown, fallback = 'Something went wrong.'): ErrorDescription {
  if (err instanceof ApiError) {
    const known = MESSAGES[err.code];
    return {
      title: known?.text ?? (err.message || fallback),
      fix: known?.fix,
      code: err.code,
      status: err.status,
    };
  }
  if (err instanceof TypeError) {
    return { title: 'Could not reach the server.', fix: 'Check your connection and try again.' };
  }
  return { title: fallback };
}

/** True for the two codes that mean "not allowed here" rather than "broken". */
export const isPlanLocked = (err: unknown) =>
  err instanceof ApiError && err.code === ErrorCode.PLAN_FEATURE_UNAVAILABLE;
export const isForbidden = (err: unknown) =>
  err instanceof ApiError && err.code === ErrorCode.FORBIDDEN;
