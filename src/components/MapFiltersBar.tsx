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
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/components/ui/input-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
    ? 'relative shrink-0 border-b border-border bg-background p-3.5'
    : 'pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5 sm:p-3';

  return (
    <div className={outerClass}>
      <Card
        size="sm"
        className={
          embedded
            ? 'relative border-0 bg-transparent py-0 shadow-none ring-0'
            : 'pointer-events-auto relative rounded-xl border border-border bg-card/98 p-3 shadow-lg backdrop-blur-md'
        }
      >
        {/* Search Bar using shadcn InputGroup */}
        <div className="flex items-center gap-2">
          {!embedded && (
            <img
              src="./rangat-icon.png"
              alt="Rangat"
              className="h-8 w-8 shrink-0 rounded-lg border border-border object-cover shadow-2xs"
            />
          )}

          <div className="relative flex-1">
            <InputGroup className="h-9 bg-background">
              <InputGroupAddon>
                <Search className="h-4 w-4 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                type="text"
                value={searchText}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => {
                  window.setTimeout(() => setSearchFocused(false), 160);
                }}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search Futala, Dharampeth, Mahaprasad…"
                aria-label="Search Nagpur places and events"
                className="text-xs font-medium"
              />
              {searchText && (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    onClick={() => onSearchChange('')}
                    aria-label="Clear search"
                    size="icon-xs"
                  >
                    <X className="h-3.5 w-3.5" />
                  </InputGroupButton>
                </InputGroupAddon>
              )}
            </InputGroup>
          </div>
        </div>

        {/* Search Quick Suggestions */}
        {searchFocused && quickSuggestions.length > 0 && (
          <Card className="absolute inset-x-0 top-11 z-40 gap-0 overflow-hidden rounded-xl border border-border py-0 shadow-xl">
            <div className="border-b border-border bg-muted/50 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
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
                  className="flex w-full items-center gap-3 px-3.5 py-2 text-left transition hover:bg-muted/60"
                >
                  <SmartImage
                    src={spot.imageUrl}
                    fallbackSrc={spot.fallbackImageUrl}
                    alt={spot.title}
                    className="h-10 w-12 shrink-0 rounded-md border border-border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-foreground">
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

        {/* Segmented Time Filter Tabs */}
        <div className="mt-2.5 flex items-center gap-1.5">
          <Tabs
            value={timeLens}
            onValueChange={(val) =>
              val && onTimeLensChange(val as TimeLens | 'all')
            }
            className="flex-1"
          >
            <TabsList className="grid h-8 w-full grid-cols-4 rounded-lg p-0.5">
              {TIME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                return (
                  <TabsTrigger
                    key={opt.id}
                    value={opt.id}
                    className="gap-1 rounded-md px-1.5 text-[11px] font-medium"
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {opt.id === 'now' ? 'Now' : opt.label}
                    </span>
                  </TabsTrigger>
                );
              })}
            </TabsList>
          </Tabs>

          {timeLens === 'festival' && (
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenFestivalGuide('shobha-yatra')}
              className="h-8 shrink-0 rounded-lg bg-[#D9561F] px-2.5 text-[11px] font-semibold text-white hover:bg-[#c24a18]"
            >
              Live Route
            </Button>
          )}
        </div>

        {/* Category Filter Row */}
        <div
          className={`mt-2.5 flex items-center gap-1.5 ${
            embedded ? 'flex-wrap' : 'no-scrollbar overflow-x-auto pb-0.5'
          }`}
        >
          <Button
            type="button"
            size="xs"
            variant={selectedCategories.length === 0 ? 'default' : 'outline'}
            onClick={onClearCategories}
            className="h-6 rounded-md px-2.5 text-[11px] font-medium"
          >
            All
          </Button>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const { Icon } = meta;
            const active = selectedCategories.includes(cat);
            return (
              <Button
                key={cat}
                type="button"
                size="xs"
                variant={active ? 'default' : 'outline'}
                onClick={() => onToggleCategory(cat)}
                className="h-6 gap-1 rounded-md px-2 text-[11px] font-medium"
                style={
                  active
                    ? {
                        backgroundColor: meta.colorHex,
                        borderColor: meta.colorHex,
                        color: '#FFFFFF',
                      }
                    : undefined
                }
              >
                <Icon className="h-3 w-3" />
                <span>{meta.label}</span>
              </Button>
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
                className="h-7 rounded-md px-2 text-[11px] font-medium"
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
              variant="outline"
              onClick={onUseGps}
              title="Use my current location"
              className="h-7 rounded-md px-2 text-[11px] font-medium text-[#0B6156]"
            >
              <Navigation className="h-3 w-3" />
              <span>Near me</span>
            </Button>
          </div>

          <div className="inline-flex items-center rounded-md border border-border bg-muted/40 p-0.5">
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusKm === opt.value;
              return (
                <Button
                  key={opt.label}
                  type="button"
                  size="xs"
                  variant={active ? 'default' : 'ghost'}
                  onClick={() => onRadiusChange(opt.value)}
                  className={`h-6 rounded-sm px-2 text-[11px] font-medium ${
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
