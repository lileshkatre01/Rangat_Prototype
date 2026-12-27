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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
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
      ? 'flex h-full flex-col overflow-y-auto bg-background'
      : 'absolute inset-x-2.5 bottom-2.5 z-30 flex max-h-[68%] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl sm:inset-x-3';

  return (
    <div className={wrapperClass}>
      {/* Hero Photo */}
      <div className="relative h-48 w-full shrink-0 border-b border-border">
        <SmartImage
          src={item.imageUrl}
          fallbackSrc={item.fallbackImageUrl}
          alt={item.title}
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/20" />

        {layout === 'panel' ? (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onClose}
            className="absolute left-3 top-3 h-7 rounded-md border border-border/60 bg-background/95 px-2.5 text-xs font-medium text-foreground shadow-sm hover:bg-background"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Close</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            onClick={onClose}
            aria-label="Close details"
            className="absolute right-2.5 top-2.5 rounded-md bg-black/55 text-white hover:bg-black/75 hover:text-white"
          >
            <X className="h-4 w-4" />
          </Button>
        )}

        {layout === 'panel' && (
          <Badge
            variant="secondary"
            className="absolute right-3 top-3 rounded-md border border-border/60 bg-background/95 text-[#0B6156] shadow-xs"
          >
            <Clock className="h-3 w-3" />
            {formatFreshness(item.freshnessMinutesAgo)}
          </Badge>
        )}

        <div className="absolute inset-x-3.5 bottom-3 text-white">
          <div className="flex items-center gap-2">
            <Badge
              className="rounded-md border-0 text-white"
              style={{ backgroundColor: meta.colorHex }}
            >
              <Icon className="h-3 w-3" />
              {meta.label}
            </Badge>
            <span className="text-[11px] font-medium text-white/90">
              {priceLabel}
            </span>
          </div>
          <h2 className="mt-1.5 text-base font-semibold leading-snug tracking-tight drop-shadow-xs">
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

      <div
        className={
          layout === 'sheet'
            ? 'flex-1 space-y-4 overflow-y-auto p-4'
            : 'space-y-4 p-4'
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-foreground">{item.startsLabel}</span>
          <Badge
            variant="secondary"
            className="rounded-md bg-[#0F7A6C]/10 font-medium text-[#0B6156]"
          >
            <Users className="h-3 w-3" />
            {item.activeCount + (isCheckedIn ? 1 : 0)} active
          </Badge>
        </div>

        <p className="text-[13px] leading-relaxed text-muted-foreground">
          {item.description}
        </p>

        {/* Quick Facts Card */}
        <Card size="sm" className="gap-2 rounded-xl bg-muted/30 p-3 shadow-none">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Current vibe</span>
            <span className="font-medium text-foreground">
              {item.crowd} · {item.vibe} · {item.wait}
            </span>
          </div>
          <Separator />
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="text-muted-foreground">Location</span>
            <span className="text-right font-medium text-foreground">
              {item.addressHint}
            </span>
          </div>
          {item.nearestMetro && (
            <>
              <Separator />
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Nearest Metro</span>
                <span className="inline-flex items-center gap-1 font-medium text-[#0B6156]">
                  <TrainFront className="h-3.5 w-3.5" />
                  {item.nearestMetro}
                </span>
              </div>
            </>
          )}
        </Card>

        {/* Linked Live Moments */}
        {spotMoments.length > 0 && (
          <Card
            size="sm"
            onClick={onOpenFeedSpot}
            className="cursor-pointer flex-row items-center justify-between rounded-xl p-2.5 transition hover:border-primary/40 hover:bg-muted/40"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <SmartImage
                src={spotMoments[0].imageDataUrl}
                fallbackSrc={
                  spotMoments[0].fallbackImageUrl ?? item.fallbackImageUrl
                }
                alt={spotMoments[0].placeTitle}
                className="h-10 w-12 shrink-0 rounded-md border border-border"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-foreground">
                  {spotMoments.length} recent photo
                  {spotMoments.length > 1 ? 's' : ''} here
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  “{spotMoments[0].caption}”
                </p>
              </div>
            </div>
            <span className="shrink-0 text-xs font-semibold text-[#0F7A6C]">
              View
            </span>
          </Card>
        )}

        {/* Festival Live Guide CTA */}
        {item.hasFestivalGuide && (
          <Button
            type="button"
            onClick={() => onOpenFestivalGuide(item.festivalId)}
            className="h-9 w-full justify-between rounded-lg bg-[#D9561F] px-3 text-xs font-semibold text-white hover:bg-[#c24a18]"
          >
            <span className="flex items-center gap-2">
              <Flame className="h-4 w-4" />
              Open Live Route, Water &amp; Exit Guide
            </span>
            <span>Open</span>
          </Button>
        )}

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <Button
            type="button"
            onClick={() => onCheckIn(item.id)}
            variant={isCheckedIn ? 'default' : 'outline'}
            className={`h-9 rounded-lg text-xs font-medium ${
              isCheckedIn
                ? 'bg-[#0F7A6C] text-white hover:bg-[#0c6559]'
                : ''
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{isCheckedIn ? 'Checked In' : 'Check In'}</span>
          </Button>

          <Button
            type="button"
            onClick={() => onOpenPlans(item.id)}
            className="h-9 rounded-lg text-xs font-medium"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Make a Plan</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => onToggleSave(item.id)}
            className={`h-9 rounded-lg text-xs font-medium ${
              isSaved
                ? 'border-[#B33A62]/40 bg-[#B33A62]/8 text-[#962B4E]'
                : ''
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`}
            />
            <span>{isSaved ? 'Saved' : 'Save spot'}</span>
          </Button>

          <Button
            variant="outline"
            nativeButton={false}
            className="h-9 rounded-lg text-xs font-medium"
            render={
              <a
                href={buildGoogleMapsDirectionsUrl(item.coordinates)}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <span>Directions</span>
            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </div>
      </div>
    </div>
  );
}
