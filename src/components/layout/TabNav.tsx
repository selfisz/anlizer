import clsx from 'clsx';
import { BarChart3, Database, LayoutDashboard, Table2 } from 'lucide-react';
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
];

interface TabNavProps {
  active: ViewId;
  onChange: (view: ViewId) => void;
}

export const TabNav = ({ active, onChange }: TabNavProps) => (
  <nav aria-label="Sekcje aplikacji" className="hidden lg:block">
    <div className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface p-1 shadow-card dark:shadow-card-dark">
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
              'no-tap-highlight inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
            )}
          >
            <Icon size={15} />
            {tab.label}
          </button>
        );
      })}
    </div>
  </nav>
);

export const MobileTabBar = ({ active, onChange }: TabNavProps) => (
  <nav
    aria-label="Sekcje aplikacji"
    className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pt-1.5 backdrop-blur-xl lg:hidden"
  >
    <ul className="mx-auto flex max-w-lg items-stretch justify-between">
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
                'no-tap-highlight flex w-full flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-[11px] font-medium transition-colors duration-200',
                isActive ? 'text-brand-600 dark:text-brand-300' : 'text-ink-faint',
              )}
            >
              <span
                className={clsx(
                  'flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-200',
                  isActive && 'bg-brand-500/12',
                )}
              >
                <Icon size={17} />
              </span>
              {tab.label}
            </button>
          </li>
        );
      })}
    </ul>
  </nav>
);
