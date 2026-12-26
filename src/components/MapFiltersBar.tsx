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
    ? 'relative shrink-0 border-b border-slate-200/80 bg-white p-3.5'
    : 'pointer-events-none absolute inset-x-0 top-0 z-20 p-2.5 sm:p-3';

  const cardClass = embedded
    ? 'relative'
    : 'pointer-events-auto relative rounded-2xl bg-white/96 p-3 shadow-lg ring-1 ring-black/6 backdrop-blur-md';

  return (
    <div className={outerClass}>
      <div className={cardClass}>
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
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => {
                window.setTimeout(() => setSearchFocused(false), 160);
              }}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Futala, Dharampeth, poha, gigs…"
              aria-label="Search Nagpur places and events"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/90 py-2 pl-9 pr-8 text-xs font-medium text-[#18172B] placeholder:text-slate-400 focus:border-[#2E2A5B] focus:bg-white focus:outline-none"
            />
            {searchText && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Search Quick Suggestions */}
        {searchFocused && quickSuggestions.length > 0 && (
          <div className="absolute inset-x-0 top-11 z-40 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="border-b border-slate-100 bg-slate-50 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              {normalized.length === 0 ? 'Trending in Nagpur' : 'Places'}
            </div>
            <div className="divide-y divide-slate-100">
              {quickSuggestions.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSearchFocused(false);
                    onPickSpotFromSearch(spot.id);
                  }}
                  className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-50"
                >
                  <SmartImage
                    src={spot.imageUrl}
                    fallbackSrc={spot.fallbackImageUrl}
                    alt={spot.title}
                    className="h-10 w-12 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#18172B]">
                      {spot.title}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {spot.areaName}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Time Filter Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {TIME_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const active = timeLens === opt.id;
            const isFestival = opt.id === 'festival';
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onTimeLensChange(opt.id)}
                className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? isFestival
                      ? 'bg-[#D9561F] text-white'
                      : 'bg-[#18172B] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{opt.label}</span>
              </button>
            );
          })}

          {timeLens === 'festival' && (
            <button
              type="button"
              onClick={() => onOpenFestivalGuide('shobha-yatra')}
              className="shrink-0 rounded-full bg-[#2E2A5B] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#232049]"
            >
              Live Route
            </button>
          )}
        </div>

        {/* Category Filter Row */}
        <div
          className={`mt-2 flex items-center gap-1.5 ${
            embedded ? 'flex-wrap' : 'no-scrollbar overflow-x-auto pb-0.5'
          }`}
        >
          <button
            type="button"
            onClick={onClearCategories}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
              selectedCategories.length === 0
                ? 'border-[#2E2A5B] bg-[#2E2A5B] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const { Icon } = meta;
            const active = selectedCategories.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onToggleCategory(cat)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-transparent text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: meta.colorHex } : undefined}
              >
                <Icon className="h-3 w-3" />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        {/* Near Me & Radius Bar */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0F7A6C]" />
            <select
              value={anchorId}
              onChange={(e) => onSelectAnchor(e.target.value)}
              aria-label="Choose Nagpur anchor area"
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-[#18172B] focus:border-[#0F7A6C] focus:outline-none"
            >
              {NAGPUR_ANCHORS.map((anchor) => (
                <option key={anchor.id} value={anchor.id}>
                  {anchor.label}
                </option>
              ))}
              {anchorId === 'gps' && <option value="gps">My Location</option>}
            </select>

            <button
              type="button"
              onClick={onUseGps}
              title="Use my current location"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0F7A6C]/10 px-2 py-1 text-[11px] font-semibold text-[#0B6156] hover:bg-[#0F7A6C]/20"
            >
              <Navigation className="h-3 w-3" />
              <span>Near me</span>
            </button>
          </div>

          <div className="flex items-center gap-1">
            {RADIUS_OPTIONS.map((opt) => {
              const active = radiusKm === opt.value;
              return (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => onRadiusChange(opt.value)}
                  className={`rounded-lg px-2 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#0F7A6C] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {gpsStatus && (
          <p className="mt-1.5 text-[11px] font-medium text-[#0B6156]">
            {gpsStatus}
          </p>
        )}
      </div>
    </div>
  );
}
