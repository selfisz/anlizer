import { Share, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { dismissIosTip, isIosTipDismissed } from '@/lib/storage';

const isIosSafari = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const webkit = /WebKit/i.test(ua);
  const chromeOrCriOS = /CriOS|FxiOS|EdgiOS|OPiOS|Chrome|Firefox|Edg/.test(ua);
  return iOS && webkit && !chromeOrCriOS;
};

const isStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    // iOS Safari przed display-mode
    ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  );
};

/**
 * iOS nie wspiera beforeinstallprompt — dyskretna instrukcja „Dodaj do ekranu początkowego”,
 * tylko poza trybem standalone i z możliwością trwałego zamknięcia.
 */
export const IosInstallTip = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStandalone() || isIosTipDismissed() || !isIosSafari()) return;
    setVisible(true);
  }, []);

  if (!visible) return null;

  return (
    <aside
      className="fixed inset-x-3 z-50 animate-fade-up rounded-2xl border border-line bg-surface/95 p-3.5 shadow-card backdrop-blur-xl dark:shadow-card-dark"
      style={{ bottom: 'calc(4.75rem + env(safe-area-inset-bottom))' }}
      role="status"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500/12 text-brand-600 dark:text-brand-300">
          <Share size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Dodaj do ekranu początkowego</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-muted">
            W Safari stuknij <span className="inline-flex translate-y-0.5 items-center font-semibold text-ink">Udostępnij</span>
            {' '}(ikona kwadratu ze strzałką), potem{' '}
            <span className="font-semibold text-ink">„Dodaj do ekranu początkowego”</span>.
            Aplikacja otworzy się bez paska Safari i będzie działać offline.
          </p>
        </div>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Zamknij podpowiedź na stałe"
          className="touch-target h-11 w-11 shrink-0 px-0"
          icon={<X size={16} />}
          onClick={() => {
            dismissIosTip();
            setVisible(false);
          }}
        />
      </div>
    </aside>
  );
};
