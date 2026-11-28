import clsx from 'clsx';
import { BarChart3, Database, LayoutDashboard, Settings, Table2 } from 'lucide-react';
import type { ViewId } from '@/types';

interface TabDefinition {
  id: ViewId;
  label: string;
  icon: typeof LayoutDashboard;
}

export const TABS: TabDefinition[] = [
  { id: 'dashboard', label: 'Pulpit', icon: LayoutDashboard },
  { id: 'wykresy', label: 'Wykresy', icon: BarChart3 },
  { id: 'tabela', label: 'Tabela', icon: Table2 },
  { id: 'dane', label: 'Dane', icon: Database },
  { id: 'ustawienia', label: 'Ustawienia', icon: Settings },
];

interface TabNavProps {
  active: ViewId;
  onChange: (view: ViewId) => void;
}

/** Górna nawigacja desktopowa — ten sam zestaw sekcji co dolny pasek iOS. */
export const TabNav = ({ active, onChange }: TabNavProps) => (
  <nav aria-label="Sekcje aplikacji" className="hidden lg:block">
    <div className="inline-flex items-center gap-1 rounded-2xl border border-line bg-surface/90 p-1.5 shadow-card backdrop-blur-xl dark:shadow-card-dark">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={clsx(
              'no-tap-highlight inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
            )}
          >
            <Icon size={16} strokeWidth={isActive ? 2.4 : 2} />
            {tab.label}
          </button>
        );
      })}
    </div>
  </nav>
);

/** Dolny pasek zakładek w stylu iOS — blur, safe-area, cele ≥ 44 px. */
export const MobileTabBar = ({ active, onChange }: TabNavProps) => (
  <nav
    aria-label="Sekcje aplikacji"
    className="fixed inset-x-0 bottom-0 z-40 border-t border-line/70 bg-surface/78 px-1 pt-1 backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
    style={{ paddingBottom: 'max(0.35rem, env(safe-area-inset-bottom))' }}
  >
    <ul className="mx-auto flex max-w-lg items-stretch">
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.id === active;
        return (
          <li key={tab.id} className="flex-1">
            <button
              type="button"
              onClick={() => onChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={clsx(
                'no-tap-highlight flex min-h-[44px] w-full flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-1 text-[10px] font-medium transition-all duration-200',
                isActive ? 'text-brand-600 dark:text-brand-300' : 'text-ink-faint',
              )}
            >
              <span
                className={clsx(
                  'flex h-7 w-11 items-center justify-center rounded-full transition-all duration-200',
                  isActive && 'bg-brand-500/14 scale-105',
                )}
              >
                <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
              </span>
              <span className={clsx(isActive && 'font-semibold')}>{tab.label}</span>
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);
