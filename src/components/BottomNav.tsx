import { NavLink } from 'react-router-dom';
import { Dumbbell, ListMusic, Radio, Settings } from 'lucide-react';
import type { ComponentType } from 'react';

interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: string;
}

/**
 * Estrutura modular da navegação inferior.
 * Novas ferramentas (Afinador, Exercícios) já têm seus slots dedicados
 * sem exigir refatoração do core de cifras.
 */
const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Repertório', icon: ListMusic },
  { to: '/tuner', label: 'Afinador', icon: Radio, badge: 'Breve' },
  { to: '/exercises', label: 'Exercícios', icon: Dumbbell, badge: 'Breve' },
  { to: '/settings', label: 'Ajustes', icon: Settings },
];

export function BottomNav() {
  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md pb-safe"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              [
                'relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                isActive
                  ? 'text-amber-400'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')
            }
          >
            <div className="relative">
              <Icon className="h-5 w-5" />
              {badge && (
                <span className="absolute -top-1.5 -right-5 rounded bg-zinc-800 px-1 py-px text-[8px] font-semibold uppercase tracking-tight text-zinc-400">
                  {badge}
                </span>
              )}
            </div>
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
