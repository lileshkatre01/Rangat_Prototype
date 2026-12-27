import {
  BellRing,
  CalendarCheck2,
  Compass,
  Flame,
  PlusCircle,
  User,
} from 'lucide-react';
import type { NavTab } from '../types/rangat';

interface BottomNavProps {
  activeTab: NavTab;
  savedCount: number;
  communityAlertCount?: number;
  onChangeTab: (tab: NavTab) => void;
}

const TABS: { id: NavTab; label: string; icon: typeof Compass }[] = [
  { id: 'map', label: 'Map', icon: Compass },
  { id: 'feed', label: 'Feed', icon: Flame },
  { id: 'add', label: 'Add', icon: PlusCircle },
  { id: 'plans', label: 'Plans', icon: CalendarCheck2 },
  { id: 'community', label: 'Community', icon: BellRing },
  { id: 'me', label: 'Me', icon: User },
];

export function BottomNav({
  activeTab,
  savedCount,
  communityAlertCount = 0,
  onChangeTab,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="z-30 grid h-16 shrink-0 grid-cols-6 border-t border-border bg-background px-0.5"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium tracking-tight transition ${
              isActive
                ? 'font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {isActive && (
              <span className="absolute top-0 h-0.5 w-8 rounded-b-sm bg-[#D9561F]" />
            )}
            <span className="relative">
              <Icon
                className={`h-5 w-5 ${
                  tab.id === 'add' ? 'text-[#D9561F]' : ''
                }`}
              />
              {tab.id === 'me' && savedCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#B33A62] px-1 text-[9px] font-bold text-white">
                  {savedCount}
                </span>
              )}
              {tab.id === 'community' && communityAlertCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9561F] px-1 text-[9px] font-bold text-white">
                  {communityAlertCount}
                </span>
              )}
            </span>
            <span className="truncate max-w-full px-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
