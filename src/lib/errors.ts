import { tr, type ErrorCode } from '@/i18n/tr';

/** Supabase/RPC hatasını kullanıcıya gösterilecek Türkçe metne çevirir. */
export function errorMessage(error: unknown): string {
  const message =
    typeof error === 'string'
      ? error
      : error && typeof error === 'object' && 'message' in error
        ? String((error as { message: unknown }).message)
        : '';
  if (message in tr.errors) return tr.errors[message as ErrorCode];
  if (/network|fetch failed|Failed to fetch/i.test(message)) return tr.errors.network;
  if (/Token has expired|invalid.*otp|otp.*invalid/i.test(message)) return tr.auth.codeInvalid;
  if (/rate limit|too many/i.test(message)) return tr.auth.tooMany;
  return tr.common.unknownError;
}
