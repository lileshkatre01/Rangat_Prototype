import {
  Compass,
  Flame,
  Plus,
  Users,
} from 'lucide-react';
import type { NavTab } from '../types/rangat';

interface BottomNavProps {
  activeTab: NavTab;
  communityAlertCount?: number;
  onChangeTab: (tab: NavTab) => void;
}

const TABS: { id: NavTab; label: string; icon: typeof Compass }[] = [
  { id: 'map', label: 'Explore', icon: Compass },
  { id: 'feed', label: 'Moments', icon: Flame },
  { id: 'add', label: 'Post', icon: Plus },
  { id: 'community', label: 'Clubs', icon: Users },
];

export function BottomNav({
  activeTab,
  communityAlertCount = 0,
  onChangeTab,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Primary navigation"
      className="z-30 grid h-16 shrink-0 grid-cols-4 border-t border-border bg-background px-1"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium tracking-tight transition ${
              isActive
                ? 'font-semibold text-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {isActive && (
              <span className="absolute top-0 h-0.5 w-10 rounded-b-sm bg-[#D9561F]" />
            )}
            <span className="relative">
              {tab.id === 'add' ? (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D9561F] text-white shadow-xs">
                  <Icon className="h-4 w-4" />
                </span>
              ) : (
                <Icon className="h-5 w-5" />
              )}
              {tab.id === 'community' && communityAlertCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D9561F] px-1 text-[9px] font-bold text-white">
                  {communityAlertCount}
                </span>
              )}
            </span>
            <span className="max-w-full truncate px-0.5">{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
