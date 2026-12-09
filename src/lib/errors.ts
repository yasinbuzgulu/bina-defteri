import { tr, type ErrorCode } from '@/i18n/tr';

const configured = Boolean(
  process.env.EXPO_PUBLIC_SUPABASE_URL && process.env.EXPO_PUBLIC_SUPABASE_KEY,
);

export function errorMessage(error: unknown, isConfigured: boolean = configured): string {
  const message =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  if (message in tr.errors) return tr.errors[message as ErrorCode];
  if (/network|fetch failed|Failed to fetch/i.test(message))
    return isConfigured ? tr.errors.network : tr.errors.notConfigured;
  if (/Token has expired|invalid.*otp|otp.*invalid/i.test(message)) return tr.auth.codeInvalid;
  const status = error && typeof error === 'object' && 'status' in error ? error.status : null;
  if (status === 429 || /rate limit|too many|you can only request this after/i.test(message))
    return tr.auth.tooMany;
  return tr.common.unknownError;
}
