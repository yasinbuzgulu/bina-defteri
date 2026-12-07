import { WifiOff } from 'lucide-react-native';

import { tr } from '@/i18n/tr';
import { errorMessage } from '@/lib/errors';

import { EmptyState } from './EmptyState';

export function ErrorState({ error, onRetry }: { error?: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      icon={WifiOff}
      title="Yüklenemedi"
      body={error ? errorMessage(error) : tr.common.loadError}
      actionTitle={onRetry ? tr.common.retry : undefined}
      onAction={onRetry}
      actionVariant="tinted"
    />
  );
}
