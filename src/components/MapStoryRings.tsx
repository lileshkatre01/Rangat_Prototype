import { Flame } from 'lucide-react';
import type { DiscoveryResult } from '../data/repository';
import { formatFreshness } from '../utils/geo';
import { CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface MapStoryRingsProps {
  results: DiscoveryResult[];
  selectedId: string | null;
  onSelectSpot: (id: string) => void;
  onOpenFestivalLive: () => void;
  compact?: boolean;
}

export function MapStoryRings({
  results,
  selectedId,
  onSelectSpot,
  onOpenFestivalLive,
  compact = false,
}: MapStoryRingsProps) {
  // Prioritize Mahaprasad live alerts and ultra-fresh spots first for Snap-style story rings
  const storySpots = [...results]
    .sort((a, b) => {
      const aAlert = a.item.notifyRadiusM ? 1 : 0;
      const bAlert = b.item.notifyRadiusM ? 1 : 0;
      if (aAlert !== bAlert) return bAlert - aAlert;
      return a.item.freshnessMinutesAgo - b.item.freshnessMinutesAgo;
    })
    .slice(0, 7);

  return (
    <div
      className={`pointer-events-auto flex items-center gap-2.5 overflow-x-auto rounded-2xl border border-border bg-white/95 shadow-md backdrop-blur-md [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
      }`}
      aria-label="Live Nagpur Story Rings"
    >
      {/* 1-Tap Festival Live Ring */}
      <button
        type="button"
        onClick={onOpenFestivalLive}
        className="group flex shrink-0 flex-col items-center gap-1 text-center focus:outline-none"
      >
        <span className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-[#D9561F] via-[#F2994A] to-[#FF6B35] p-0.5 shadow-sm transition-transform group-hover:scale-105 group-active:scale-95">
          <span className="flex h-full w-full items-center justify-center rounded-full bg-white">
            <Flame className="h-5 w-5 text-[#D9561F]" />
          </span>
          <span className="absolute -bottom-0.5 rounded-full bg-[#D9561F] px-1.5 py-[1px] text-[8px] font-bold uppercase tracking-wide text-white shadow">
            Live
          </span>
        </span>
        <span className="max-w-[54px] truncate text-[10px] font-semibold text-[#B24112]">
          Shobha
        </span>
      </button>

      {storySpots.map(({ item }) => {
        const isSelected = item.id === selectedId;
        const isMahaprasad = Boolean(item.notifyRadiusM);
        const isVeryFresh = item.freshnessMinutesAgo <= 45;
        const meta = CATEGORY_META[item.category];
        const { Icon } = meta;

        const ringClass = isSelected
          ? 'ring-2 ring-[#1D1856] ring-offset-2 ring-offset-white'
          : isMahaprasad
            ? 'bg-gradient-to-tr from-[#D9561F] to-[#F59E0B] p-[2px]'
            : isVeryFresh
              ? 'bg-gradient-to-tr from-[#0F7A6C] to-[#34D399] p-[2px]'
              : 'bg-slate-200 p-[2px]';

        const shortLabel =
          item.title.split('—')[0]?.split('(')[0]?.trim().split(' ').slice(0, 2).join(' ') ||
          item.areaName;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSpot(item.id)}
            title={`${item.title} · ${formatFreshness(item.freshnessMinutesAgo)}`}
            className="group flex shrink-0 flex-col items-center gap-1 text-center focus:outline-none"
          >
            <span
              className={`relative block h-11 w-11 rounded-full transition-transform group-hover:scale-105 group-active:scale-95 ${ringClass}`}
            >
              <span className="block h-full w-full overflow-hidden rounded-full border-2 border-white bg-muted">
                <SmartImage
                  eager
                  src={item.imageUrl}
                  fallbackSrc={item.fallbackImageUrl}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
              </span>
              <span
                className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white bg-white shadow-xs"
                aria-hidden
              >
                <Icon className={`h-2.5 w-2.5 ${meta.textClass}`} />
              </span>
            </span>
            <span
              className={`max-w-[58px] truncate text-[10px] font-medium ${
                isSelected ? 'font-bold text-[#1D1856]' : 'text-foreground'
              }`}
            >
              {shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}
