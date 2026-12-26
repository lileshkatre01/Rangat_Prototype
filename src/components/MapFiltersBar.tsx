import { useState } from 'react';
import {
  Calendar,
  Clock,
  Flame,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { NAGPUR_ANCHORS } from '../data/nagpurSeed';
import type {
  Category,
  DiscoveryItem,
  RadiusKm,
  TimeLens,
} from '../types/rangat';
import { ALL_CATEGORIES, CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface MapFiltersBarProps {
  allSpots: DiscoveryItem[];
  searchText: string;
  onSearchChange: (value: string) => void;
  onPickSpotFromSearch: (spotId: string) => void;
  timeLens: TimeLens | 'all';
  onTimeLensChange: (value: TimeLens | 'all') => void;
  selectedCategories: Category[];
  onToggleCategory: (category: Category) => void;
  onClearCategories: () => void;
  anchorId: string;
  onSelectAnchor: (anchorId: string) => void;
  onUseGps: () => void;
  gpsStatus: string | null;
  radiusKm: RadiusKm;
  onRadiusChange: (radius: RadiusKm) => void;
  onOpenFestivalGuide: (festivalId?: string) => void;
  embedded?: boolean;
}

const TIME_OPTIONS: {
  id: TimeLens | 'all';
  label: string;
  icon: typeof Sparkles;
}[] = [
  { id: 'all', label: 'Today', icon: Sparkles },
  { id: 'now', label: 'Right Now', icon: Clock },
  { id: 'weekend', label: 'Weekend', icon: Calendar },
  { id: 'festival', label: 'Festival', icon: Flame },
];

const RADIUS_OPTIONS: { value: RadiusKm; label: string }[] = [
  { value: null, label: 'All' },
  { value: 2, label: '2 km' },
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
];

export function MapFiltersBar({
  allSpots,
  searchText,
  onSearchChange,
  onPickSpotFromSearch,
  timeLens,
  onTimeLensChange,
  selectedCategories,
  onToggleCategory,
  onClearCategories,
  anchorId,
  onSelectAnchor,
  onUseGps,
  gpsStatus,
  radiusKm,
  onRadiusChange,
  onOpenFestivalGuide,
  embedded = false,
}: MapFiltersBarProps) {
  const [searchFocused, setSearchFocused] = useState(false);

  const normalized = searchText.trim().toLowerCase();
  const quickSuggestions = (
    normalized.length === 0
      ? allSpots.slice(0, 5)
      : allSpots.filter((spot) =>
          `${spot.title} ${spot.areaName} ${spot.category} ${spot.nearestMetro ?? ''}`
            .toLowerCase()
            .includes(normalized),
        )
  ).slice(0, 5);

  const outerClass = embedded
    ? 'relative shrink-0 border-b border-border bg-card p-3.5'
    : 'pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5 sm:p-3';

  return (
    <div className={outerClass}>
      <Card
        size="sm"
        className={
          embedded
            ? 'relative border-0 bg-transparent py-0 shadow-none ring-0'
            : 'pointer-events-auto relative rounded-2xl bg-card/96 p-3 shadow-lg backdrop-blur-md'
        }
      >
        {/* Search Bar */}
        <div className="flex items-center gap-2">
          {!embedded && (
            <img
              src="./rangat-icon.png"
              alt="Rangat"
              className="h-8 w-8 shrink-0 rounded-xl object-cover shadow-xs"
            />
          )}

          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              value={searchText}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setSearchFocused(false), 160);
              }}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Futala, Dharampeth, Mahaprasad…"
              aria-label="Search Nagpur places and events"
              className="h-9 rounded-xl bg-muted/50 pl-8 pr-8 text-xs font-medium"
            />
            {searchText && (
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Search Quick Suggestions */}
        {searchFocused && quickSuggestions.length > 0 && (
          <Card className="absolute inset-x-0 top-11 z-40 gap-0 overflow-hidden rounded-2xl py-0 shadow-2xl">
            <div className="border-b border-border bg-muted/50 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {normalized.length === 0 ? 'Trending in Nagpur' : 'Places'}
            </div>
            <div className="divide-y divide-border">
              {quickSuggestions.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSearchFocused(false);
                    onPickSpotFromSearch(spot.id);
                  }}
                  className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-muted/60"
                >
                  <SmartImage
                    src={spot.imageUrl}
                    fallbackSrc={spot.fallbackImageUrl}
                    alt={spot.title}
                    className="h-10 w-12 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-foreground">
                      {spot.title}
                    </p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {spot.areaName}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </Card>
        )}

        {/* Time Filter Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {TIME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = timeLens === opt.id;
            const isFestival = opt.id === 'festival';
            return (
              <Button
                key={opt.id}
                type="button"
                size="xs"
                variant={active ? 'default' : 'secondary'}
                onClick={() => onTimeLensChange(opt.id)}
                className={`rounded-full px-2.5 text-[11px] font-semibold ${
                  active && isFestival
                    ? 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
                    : ''
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{opt.label}</span>
              </Button>
            );
          })}

          {timeLens === 'festival' && (
            <Button
              type="button"
              size="xs"
              onClick={() => onOpenFestivalGuide('shobha-yatra')}
              className="rounded-full px-2.5 text-[11px] font-bold"
            >
              Live Route
            </Button>
          )}
        </div>

        {/* Category Filter Row */}
        <div
          className={`mt-2 flex items-center gap-1.5 ${
            embedded ? 'flex-wrap' : 'no-scrollbar overflow-x-auto pb-0.5'
          }`}
        >
          <Badge
            render={<button type="button" onClick={onClearCategories} />}
            variant={selectedCategories.length === 0 ? 'default' : 'outline'}
            className="h-6 cursor-pointer px-2.5 text-[11px] font-semibold"
          >
            All
          </Badge>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const { Icon } = meta;
            const active = selectedCategories.includes(cat);
            return (
              <Badge
                key={cat}
                render={
                  <button
                    type="button"
                    onClick={() => onToggleCategory(cat)}
                  />
                }
                variant={active ? 'default' : 'outline'}
                className="h-6 cursor-pointer gap-1 px-2.5 text-[11px] font-semibold"
                style={
                  active
                    ? { backgroundColor: meta.colorHex, color: '#FFFFFF' }
                    : undefined
                }
              >
                <Icon className="h-3 w-3" />
                <span>{meta.label}</span>
              </Badge>
            );
          })}
        </div>

        <Separator className="my-2.5" />

        {/* Near Me & Radius Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F7A6C]" />
            <Select
              value={anchorId}
              onValueChange={(val) => {
                if (val) onSelectAnchor(val);
              }}
            >
              <SelectTrigger
                size="sm"
                aria-label="Choose Nagpur anchor area"
                className="h-7 rounded-lg bg-muted/50 px-2 text-[11px] font-semibold"
              >
                <SelectValue>
                  {anchorId === 'gps'
                    ? 'My Location'
                    : (NAGPUR_ANCHORS.find((a) => a.id === anchorId)?.label ??
                      anchorId)}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start">
                {NAGPUR_ANCHORS.map((anchor) => (
                  <SelectItem
                    key={anchor.id}
                    value={anchor.id}
                    className="text-xs"
                  >
                    {anchor.label}
                  </SelectItem>
                ))}
                {anchorId === 'gps' && (
                  <SelectItem value="gps" className="text-xs">
                    My Location
                  </SelectItem>
                )}
              </SelectContent>
            </Select>

            <Button
              type="button"
              size="xs"
              variant="secondary"
              onClick={onUseGps}
              title="Use my current location"
              className="rounded-lg bg-[#0F7A6C]/10 text-[#0B6156] hover:bg-[#0F7A6C]/20"
            >
              <Navigation className="h-3 w-3" />
              <span>Near me</span>
            </Button>
          </div>

          <div className="flex items-center gap-1">
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusKm === opt.value;
              return (
                <Button
                  key={opt.label}
                  type="button"
                  size="xs"
                  variant={active ? 'default' : 'secondary'}
                  onClick={() => onRadiusChange(opt.value)}
                  className={`rounded-lg px-2 text-[11px] font-semibold ${
                    active ? 'bg-[#0F7A6C] text-white hover:bg-[#0c6559]' : ''
                  }`}
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </div>

        {gpsStatus && (
          <p className="mt-1.5 text-[11px] font-medium text-[#0B6156]">
            {gpsStatus}
          </p>
        )}
      </Card>
    </div>
  );
}
