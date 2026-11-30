import { Info, Monitor, Moon, Smartphone, Sun } from 'lucide-react';
import { GlossaryCard } from '@/components/GlossaryCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { ThresholdSettings } from '@/components/panels/ThresholdSettings';
import { useThemeMode } from '@/theme-context';
import type { ThemePreference, ThresholdConfig } from '@/types';

interface SettingsViewProps {
  thresholds: ThresholdConfig;
  onThresholdsChange: (next: ThresholdConfig) => void;
  standalone: boolean;
}

export const SettingsView = ({ thresholds, onThresholdsChange, standalone }: SettingsViewProps) => {
  const { preference, setPreference, theme } = useThemeMode();

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Wygląd"
          subtitle="Tryb systemowy podąża za ustawieniem iOS / macOS. Zmiana działa od razu i jest zapamiętywana lokalnie."
          icon={theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
        />
        <div className="space-y-4 px-4 pb-5 pt-3 sm:px-5">
          <Segmented<ThemePreference>
            ariaLabel="Motyw aplikacji"
            value={preference}
            onChange={setPreference}
            options={[
              { value: 'system', label: 'Systemowy', hint: 'Jak w ustawieniach urządzenia' },
              { value: 'light', label: 'Jasny' },
              { value: 'dark', label: 'Ciemny' },
            ]}
          />
          <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-muted">
            <Monitor size={14} className="mt-0.5 shrink-0" />
            Aktualnie aktywny: {theme === 'dark' ? 'ciemny' : 'jasny'}
            {preference === 'system' ? ' (z systemu)' : ''}.
          </p>
        </div>
      </Card>

      <ThresholdSettings thresholds={thresholds} onChange={onThresholdsChange} />

      <GlossaryCard />

      <Card>
        <CardHeader
          title="Instalacja i dane"
          subtitle="Aplikacja działa w pełni lokalnie — bez konta i bez backendu."
          icon={<Smartphone size={16} />}
        />
        <ul className="space-y-3 px-4 pb-5 pt-2 text-sm text-ink-muted sm:px-5">
          <li className="flex gap-2">
            <Info size={15} className="mt-0.5 shrink-0 text-brand-500" />
            <span>
              Tryb: <span className="font-medium text-ink">{standalone ? 'zainstalowana (standalone)' : 'w przeglądarce'}</span>.
              Dane w <code className="rounded bg-surface-muted px-1 text-xs">localStorage</code> przeżywają
              dodanie do ekranu początkowego na iPhonie.
            </span>
          </li>
          <li className="flex gap-2">
            <Info size={15} className="mt-0.5 shrink-0 text-brand-500" />
            <span>
              Na iPhonie: Safari → Udostępnij → „Dodaj do ekranu początkowego”. Po instalacji startuje z własną
              ikoną i ekranem startowym, bez paska Safari.
            </span>
          </li>
          <li className="flex gap-2">
            <Info size={15} className="mt-0.5 shrink-0 text-brand-500" />
            <span>
              Service worker cache’uje aplikację — po pierwszej wizycie działa też offline. Aktualizacje
              pojawiają się jako powiadomienie „Odśwież”.
            </span>
          </li>
        </ul>
      </Card>
    </div>
  );
};
