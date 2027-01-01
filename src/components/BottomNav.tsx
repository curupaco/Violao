import { NavLink } from 'react-router-dom';
import { BookOpen, Dumbbell, ListMusic, Settings, Wrench } from 'lucide-react';
import type { ComponentType } from 'react';
import { useTheme } from '../hooks/useTheme';

interface NavItem {
  to: string;
  label: string;
  kidsLabel?: string;
  icon: ComponentType<{ className?: string }>;
  hideInKids?: boolean;
}

/**
 * Estrutura modular da navegação inferior:
 * Adulto: Repertório | Exercícios | Materiais | Ferramentas | Ajustes
 * Kids:   Repertório | Missões    | Ferramentas | Ajustes
 */
const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Repertório', icon: ListMusic },
  { to: '/exercises', label: 'Exercícios', kidsLabel: 'Missões', icon: Dumbbell },
  { to: '/materials', label: 'Materiais', icon: BookOpen, hideInKids: true },
  { to: '/tools', label: 'Ferramentas', icon: Wrench },
  { to: '/settings', label: 'Ajustes', icon: Settings },
];

export function BottomNav() {
  const { isKidsMode } = useTheme();
  const visibleItems = isKidsMode
    ? NAV_ITEMS.filter((item) => !item.hideInKids)
    : NAV_ITEMS;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md pb-safe"
    >
      <div
        className={`mx-auto grid max-w-2xl ${
          visibleItems.length === 4 ? 'grid-cols-4' : 'grid-cols-5'
        }`}
      >
        {visibleItems.map(({ to, label, kidsLabel, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              [
                'relative flex flex-col items-center justify-center gap-1 transition-colors font-medium',
                isKidsMode ? 'py-3 text-xs' : 'py-2.5 text-[10px] sm:text-[11px]',
                isActive
                  ? 'text-amber-400'
                  : 'text-zinc-400 hover:text-zinc-200',
              ].join(' ')
            }
          >
            <Icon className={isKidsMode ? 'h-5 w-5' : 'h-5 w-5'} />
            <span className="truncate max-w-full px-0.5">
              {isKidsMode && kidsLabel ? kidsLabel : label}
            </span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
