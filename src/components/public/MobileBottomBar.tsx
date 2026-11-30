import { Home, Trees, Building2, PlusSquare } from 'lucide-react';
import type { PublicRoute } from '../../types/index.ts';

interface MobileBottomBarProps {
  activeRoute: PublicRoute;
  onNavigate: (route: PublicRoute) => void;
}

export function MobileBottomBar({ activeRoute, onNavigate }: MobileBottomBarProps) {
  const items: { label: string; route: PublicRoute; icon: typeof Home }[] = [
    { label: 'Home', route: 'home', icon: Home },
    { label: 'Agri', route: 'agricultural', icon: Trees },
    { label: 'Resi/Ind', route: 'residential-industrial', icon: Building2 },
    { label: 'Sell', route: 'sell', icon: PlusSquare },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FBF9F6]/95 backdrop-blur-xl border-t border-[#E4E2DF] px-2 h-14 flex items-center justify-around"
      aria-label="Mobile Bottom Navigation"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeRoute === item.route;
        return (
          <button
            key={item.route}
            type="button"
            onClick={() => onNavigate(item.route)}
            className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] text-[10px] font-medium transition-colors ${
              active ? 'text-[#AC2A5E] font-semibold' : 'text-[#45474B]'
            }`}
          >
            <Icon className="w-4 h-4 mb-0.5" />
            <span className="whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
