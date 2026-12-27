import { Check, ChevronDown, ChevronUp, Clock, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  checkedInIds?: string[];
  onCheckIn?: (id: string) => void;
}

export function NearbyListDrawer({
  results,
  expanded,
  onToggleExpand,
  onSelectItem,
  anchorLabel,
  checkedInIds = [],
  onCheckIn,
}: NearbyListDrawerProps) {
  return (
    <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-20 sm:inset-x-3">
      <Card className="pointer-events-auto gap-0 overflow-hidden rounded-xl border border-border bg-card/98 py-0 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={onToggleExpand}
          className="flex w-full items-center justify-between px-3.5 py-2.5 text-left transition hover:bg-muted/50"
        >
          <div className="flex items-center gap-2">
            <Badge className="h-5 min-w-5 justify-center rounded-md px-1.5 text-[11px] font-bold">
              {results.length}
            </Badge>
            <span className="text-xs font-semibold tracking-tight text-foreground">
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
          <ScrollArea className="max-h-64 border-t border-border">
            <div className="divide-y divide-border">
              {results.length === 0 ? (
                <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                  No spots match these filters. Try widening the radius.
                </div>
              ) : (
                results.map(({ item, distanceMeters }) => {
                  const meta = CATEGORY_META[item.category];
                  const { Icon } = meta;
                  const checkedIn = checkedInIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelectItem(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectItem(item.id);
                        }
                      }}
                      className="flex w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-muted/50"
                    >
                      <SmartImage
                        src={item.imageUrl}
                        fallbackSrc={item.fallbackImageUrl}
                        alt={item.title}
                        className="h-12 w-14 shrink-0 rounded-lg border border-border"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${meta.textClass}`}
                          >
                            <Icon className="h-3 w-3" />
                            {meta.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#0B6156]">
                            <Clock className="h-2.5 w-2.5" />
                            {formatFreshness(item.freshnessMinutesAgo)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-bold text-foreground">
                          {item.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                          {item.areaName} · {item.crowd}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                        <div>
                          <span className="block text-xs font-bold text-primary">
                            {formatDistance(distanceMeters)}
                          </span>
                          <span className="text-[10px] font-medium text-muted-foreground">
                            {item.priceInr && item.priceInr > 0
                              ? `₹${item.priceInr}`
                              : 'Free'}
                          </span>
                        </div>
                        {onCheckIn && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onCheckIn(item.id);
                            }}
                            className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                              checkedIn
                                ? 'border-[#0F7A6C]/40 bg-[#0F7A6C]/10 text-[#0B6156]'
                                : 'border-border bg-white text-foreground hover:border-[#D9561F]/50 hover:text-[#D9561F]'
                            }`}
                          >
                            {checkedIn && <Check className="h-2.5 w-2.5" />}
                            <span>{checkedIn ? 'Checked' : 'Check In'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        )}
      </Card>
    </div>
  );
}
