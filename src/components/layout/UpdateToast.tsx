import { RefreshCw, WifiOff, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface UpdateToastProps {
  needRefresh: boolean;
  offlineReady: boolean;
  onApplyUpdate: () => void;
  onDismissOfflineReady: () => void;
}

export const UpdateToast = ({ needRefresh, offlineReady, onApplyUpdate, onDismissOfflineReady }: UpdateToastProps) => {
  if (!needRefresh && !offlineReady) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">
      <div className="pointer-events-auto flex animate-fade-up items-center gap-3 rounded-xl border border-line bg-surface px-4 py-3 shadow-card dark:shadow-card-dark">
        {needRefresh ? (
          <>
            <RefreshCw size={16} className="shrink-0 text-brand-600 dark:text-brand-300" />
            <p className="text-sm text-ink-muted">Dostępna jest nowa wersja aplikacji.</p>
            <Button size="sm" variant="primary" onClick={onApplyUpdate}>
              Odśwież
            </Button>
          </>
        ) : (
          <>
            <WifiOff size={16} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
            <p className="text-sm text-ink-muted">Aplikacja jest gotowa do pracy offline.</p>
            <Button
              size="sm"
              variant="ghost"
              aria-label="Zamknij powiadomienie"
              onClick={onDismissOfflineReady}
              icon={<X size={14} />}
              className="w-8 px-0"
            />
          </>
        )}
      </div>
    </div>
  );
};
