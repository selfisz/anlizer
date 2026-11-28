import { CloudOff, Download, Moon, Sun } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useThemeMode } from '@/theme-context';

interface HeaderProps {
  periodLabel: string;
  online: boolean;
  installable: boolean;
  onInstall: () => void;
}

export const Header = ({ periodLabel, online, installable, onInstall }: HeaderProps) => {
  const { isDark, toggleTheme } = useThemeMode();

  return (
    <header className="safe-top sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-xl transition-colors duration-300">
      <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-3 px-3 sm:px-5 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-sm">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <rect x="3" y="12" width="3.4" height="9" rx="1.2" fill="#fff" fillOpacity="0.95" />
              <rect x="8.4" y="7.5" width="3.4" height="13.5" rx="1.2" fill="#fff" fillOpacity="0.95" />
              <rect x="13.8" y="10" width="3.4" height="11" rx="1.2" fill="#fbbf24" />
              <rect x="19.2" y="4" width="3.4" height="17" rx="1.2" fill="#fbbf24" />
            </svg>
          </span>
          <div className="min-w-0">
            <h1 className="font-display truncate text-sm font-semibold leading-tight tracking-tight text-ink sm:text-base">
              Analiza Rejonów
            </h1>
            <p className="truncate text-xs text-ink-muted">{periodLabel}</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {!online ? (
            <Badge tone="warn" title="Aplikacja działa offline na danych z pamięci urządzenia">
              <CloudOff size={12} />
              Offline
            </Badge>
          ) : null}
          {installable ? (
            <Button size="sm" variant="primary" icon={<Download size={14} />} onClick={onInstall}>
              <span className="hidden sm:inline">Zainstaluj</span>
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="secondary"
            aria-label={isDark ? 'Włącz tryb jasny' : 'Włącz tryb ciemny'}
            onClick={toggleTheme}
            icon={isDark ? <Sun size={15} /> : <Moon size={15} />}
            className="touch-target h-11 w-11 px-0"
          />
        </div>
      </div>
    </header>
  );
};
