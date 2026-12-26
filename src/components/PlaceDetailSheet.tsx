import {
  ArrowLeft,
  Bookmark,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  MapPin,
  TrainFront,
  Users,
  X,
} from 'lucide-react';
import type { DiscoveryResult } from '../data/repository';
import type { MomentItem } from '../types/rangat';
import {
  buildGoogleMapsDirectionsUrl,
  formatDistance,
  formatFreshness,
} from '../utils/geo';
import { CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface PlaceDetailSheetProps {
  result: DiscoveryResult;
  spotMoments: MomentItem[];
  isSaved: boolean;
  isCheckedIn: boolean;
  layout?: 'sheet' | 'panel';
  onToggleSave: (id: string) => void;
  onCheckIn: (id: string) => void;
  onOpenPlans: (id: string) => void;
  onOpenFestivalGuide: (festivalId?: string) => void;
  onOpenFeedSpot: () => void;
  onClose: () => void;
}

export function PlaceDetailSheet({
  result,
  spotMoments,
  isSaved,
  isCheckedIn,
  layout = 'sheet',
  onToggleSave,
  onCheckIn,
  onOpenPlans,
  onOpenFestivalGuide,
  onOpenFeedSpot,
  onClose,
}: PlaceDetailSheetProps) {
  const { item, distanceMeters } = result;
  const meta = CATEGORY_META[item.category];
  const { Icon } = meta;
  const priceLabel =
    item.priceInr && item.priceInr > 0 ? `~₹${item.priceInr}` : 'Free entry';

  const wrapperClass =
    layout === 'panel'
      ? 'flex h-full flex-col overflow-y-auto bg-white'
      : 'absolute inset-x-2.5 bottom-2.5 z-30 max-h-[62%] overflow-y-auto rounded-2xl bg-white shadow-2xl ring-1 ring-black/8 sm:inset-x-3';

  return (
    <div className={wrapperClass}>
      {/* Clean Hero Photo */}
      <div className="relative h-44 w-full shrink-0">
        <SmartImage
          src={item.imageUrl}
          fallbackSrc={item.fallbackImageUrl}
          alt={item.title}
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/20" />

        {layout === 'panel' ? (
          <button
            type="button"
            onClick={onClose}
            className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-[#18172B] shadow-md hover:bg-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All spots</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="absolute right-2.5 top-2.5 rounded-full bg-black/55 p-1.5 text-white backdrop-blur-xs hover:bg-black/75"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {layout === 'panel' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-bold text-[#0B6156] shadow-xs">
              <Clock className="h-3 w-3" />
              {formatFreshness(item.freshnessMinutesAgo)}
            </span>
          )}
        </div>

        <div className="absolute inset-x-3.5 bottom-3 text-white">
          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
              style={{ backgroundColor: meta.colorHex }}
            >
              <Icon className="h-3 w-3" />
              {meta.label}
            </span>
            <span className="text-[11px] font-semibold text-white/90">
              {priceLabel}
            </span>
          </div>
          <h2 className="mt-1 text-base font-extrabold leading-snug drop-shadow-xs">
            {item.title}
          </h2>
          <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/90">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9561F]" />
            <span className="truncate">
              {item.areaName} · {formatDistance(distanceMeters)} away
            </span>
          </p>
        </div>
      </div>

      <div className="space-y-3.5 p-4">
        {/* Timing & Live Crowd Line */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 text-xs">
          <span className="font-bold text-[#18172B]">{item.startsLabel}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#0F7A6C]">
            <Users className="h-3.5 w-3.5" />
            {item.activeCount + (isCheckedIn ? 1 : 0)} people active
          </span>
        </div>

        <p className="text-[13px] leading-relaxed text-slate-600">
          {item.description}
        </p>

        {/* Clean Vibe & Transit Metadata */}
        <div className="space-y-2 border-y border-slate-100 py-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-medium text-slate-500">Current vibe</span>
            <span className="font-bold text-[#18172B]">
              {item.crowd} · {item.vibe} · {item.wait}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-slate-500">Location</span>
            <span className="text-right font-semibold text-[#18172B]">
              {item.addressHint}
            </span>
          </div>
          {item.nearestMetro && (
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-slate-500">Nearest Metro</span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#0B6156]">
                <TrainFront className="h-3.5 w-3.5" />
                {item.nearestMetro}
              </span>
            </div>
          )}
        </div>

        {/* Linked Live Moments */}
        {spotMoments.length > 0 && (
          <button
            type="button"
            onClick={onOpenFeedSpot}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 p-2.5 text-left transition hover:border-[#2E2A5B]/30 hover:bg-slate-50"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <SmartImage
                src={spotMoments[0].imageDataUrl}
                fallbackSrc={
                  spotMoments[0].fallbackImageUrl ?? item.fallbackImageUrl
                }
                alt={spotMoments[0].placeTitle}
                className="h-10 w-12 shrink-0 rounded-lg"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#18172B]">
                  {spotMoments.length} recent photo
                  {spotMoments.length > 1 ? 's' : ''} here
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  “{spotMoments[0].caption}”
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-bold text-[#0F7A6C]">
              View
            </span>
          </button>
        )}

        {/* Festival Live Guide CTA */}
        {item.hasFestivalGuide && (
          <button
            type="button"
            onClick={() => onOpenFestivalGuide(item.festivalId)}
            className="flex w-full items-center justify-between rounded-xl bg-[#D9561F] px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#c24a18]"
          >
            <span className="flex items-center gap-2">
              <Flame className="h-4 w-4" />
              Open Live Route, Water &amp; Exit Guide
            </span>
            <span>Open</span>
          </button>
        )}

        {/* Primary Action Grid */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onCheckIn(item.id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition ${
              isCheckedIn
                ? 'bg-[#0F7A6C] text-white'
                : 'bg-[#0F7A6C]/10 text-[#0B6156] hover:bg-[#0F7A6C]/18'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isCheckedIn ? 'Checked In' : 'Check In'}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenPlans(item.id)}
            className="flex items-center justify-center gap-1.5 rounded-xl bg-[#2E2A5B] py-2.5 text-xs font-bold text-white transition hover:bg-[#232049]"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Make a Plan</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(item.id)}
            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition ${
              isSaved
                ? 'border-[#B33A62]/40 bg-[#B33A62]/8 text-[#962B4E]'
                : 'border-slate-200 bg-white text-[#18172B] hover:bg-slate-50'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
            />
            <span>{isSaved ? 'Saved' : 'Save spot'}</span>
          </button>

          <a
            href={buildGoogleMapsDirectionsUrl(item.coordinates)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-[#18172B] transition hover:bg-slate-50"
          >
            <span>Directions</span>
            <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
          </a>
        </div>
      </div>
    </div>
  );
}
