import { ChevronDown, ChevronUp, Clock, MapPin } from 'lucide-react';
import type { DiscoveryResult } from '../data/repository';
import { formatDistance, formatFreshness } from '../utils/geo';
import { CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface NearbyListDrawerProps {
  results: DiscoveryResult[];
  expanded: boolean;
  onToggleExpand: () => void;
  onSelectItem: (id: string) => void;
  anchorLabel: string;
}

export function NearbyListDrawer({
  results,
  expanded,
  onToggleExpand,
  onSelectItem,
  anchorLabel,
}: NearbyListDrawerProps) {
  return (
    <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 sm:inset-x-3">
      <div className="pointer-events-auto overflow-hidden rounded-2xl bg-white/96 shadow-xl ring-1 ring-black/8 backdrop-blur-md">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2E2A5B] px-1.5 text-[11px] font-bold text-white">
              {results.length}
            </span>
            <span className="text-xs font-bold text-[#18172B]">
              {results.length === 1 ? 'place' : 'places'} around {anchorLabel}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F7A6C]">
            <span>{expanded ? 'Hide' : 'List'}</span>
            {expanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </span>
        </button>

        {expanded && (
          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
            {results.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                No spots match these filters. Try widening the radius.
              </div>
            ) : (
              results.map(({ item, distanceMeters }) => {
                const meta = CATEGORY_META[item.category];
                const { Icon } = meta;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectItem(item.id)}
                    className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-slate-50"
                  >
                    <SmartImage
                      src={item.imageUrl}
                      fallbackSrc={item.fallbackImageUrl}
                      alt={item.title}
                      className="h-12 w-14 shrink-0 rounded-xl"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-bold ${meta.textClass}`}
                        >
                          <Icon className="h-3 w-3" />
                          {meta.label}
                        </span>
                        <span className="text-[10px] text-slate-400">·</span>
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#0B6156]">
                          <Clock className="h-2.5 w-2.5" />
                          {formatFreshness(item.freshnessMinutesAgo)}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs font-bold text-[#18172B]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                        <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                        {item.areaName} · {item.crowd}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-xs font-bold text-[#2E2A5B]">
                        {formatDistance(distanceMeters)}
                      </span>
                      <span className="text-[10px] font-medium text-slate-500">
                        {item.priceInr && item.priceInr > 0
                          ? `₹${item.priceInr}`
                          : 'Free'}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
