import { useState } from 'react';
import {
  Award,
  Bookmark,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPin,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { NAGPUR_PASSPORT_STAMPS } from '../data/nagpurSeed';
import type { DiscoveryItem, MomentItem } from '../types/rangat';
import { formatFreshness } from '../utils/geo';
import { buildMomentBackdropSvg } from '../utils/imageStrip';
import { CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface MeTabProps {
  spots: DiscoveryItem[];
  savedIds: string[];
  checkedInIds: string[];
  moments: MomentItem[];
  onJumpToPlace: (placeId: string) => void;
  onOpenModerationDemo: () => void;
  onResetDemo: () => void;
}

export function MeTab({
  spots,
  savedIds,
  checkedInIds,
  moments,
  onJumpToPlace,
  onOpenModerationDemo,
  onResetDemo,
}: MeTabProps) {
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [deleteToast, setDeleteToast] = useState(false);

  const savedSpots = spots.filter((s) => savedIds.includes(s.id));
  const checkedSpots = spots.filter((s) => checkedInIds.includes(s.id));
  const ownMemories = moments.filter((m) => m.isOwnMemory);

  const foodCheckins = checkedSpots.filter((s) => s.category === 'food').length;
  const foodMoments = ownMemories.filter((m) => m.category === 'food').length;
  const foodExplorationCount = Math.min(3, Math.max(foodCheckins, foodMoments) + 1);

  const cultureExplored = checkedSpots.some(
    (s) => s.category === 'culture' || s.hasFestivalGuide,
  );

  const stampsEarnedCount = NAGPUR_PASSPORT_STAMPS.filter((s) => {
    if (s.id === 'stamp-poha') return foodExplorationCount >= 3;
    if (s.id === 'stamp-heritage') return cultureExplored;
    return s.earned;
  }).length;

  return (
    <div className="flex flex-1 flex-col overflow-y-auto bg-muted/40 p-3.5 sm:p-5">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        {/* Passport Header */}
        <Card className="overflow-hidden rounded-xl border border-primary/20 bg-gradient-to-br from-[#2E2A5B] via-[#282452] to-[#1D1B38] py-0 text-white shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3.5">
                <Avatar className="size-12 rounded-xl">
                  <AvatarFallback className="rounded-xl bg-[#D9561F] text-base font-bold text-white">
                    AK
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-lg font-semibold tracking-tight">Aarav Kulkarni</h1>
                  <p className="text-xs text-white/75">
                    Nagpur Passport · 18+ Member
                  </p>
                </div>
              </div>
              <div className="rounded-lg bg-white/95 px-2.5 py-1.5 shadow-xs">
                <img
                  src="./rangat-logo.png"
                  alt="Rangat"
                  className="h-5 w-auto object-contain"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4 text-center">
              <div>
                <span className="block text-lg font-semibold">
                  {stampsEarnedCount}/{NAGPUR_PASSPORT_STAMPS.length}
                </span>
                <span className="text-[11px] text-white/75">Stamps</span>
              </div>
              <div>
                <span className="block text-lg font-semibold">
                  {checkedSpots.length}
                </span>
                <span className="text-[11px] text-white/75">Check-ins</span>
              </div>
              <div>
                <span className="block text-lg font-semibold">
                  {savedSpots.length}
                </span>
                <span className="text-[11px] text-white/75">Saved</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Monthly Challenge */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Target className="h-4 w-4 text-[#D9561F]" />
                <span>Monthly Exploration Challenge</span>
              </h2>
              <Badge
                variant="secondary"
                className="rounded-md bg-[#0F7A6C]/12 text-xs font-semibold text-[#0F7A6C]"
              >
                {foodExplorationCount} / 3
              </Badge>
            </div>
            <p className="mt-1.5 text-sm font-semibold text-foreground">
              Try 3 local Nagpur food spots
            </p>
            <p className="text-xs text-muted-foreground">
              Check in at any street stall or local spot—no minimum spend
              needed.
            </p>
            <Progress
              value={(foodExplorationCount / 3) * 100}
              className="mt-3 *:data-[slot=progress-track]:h-2 [&_[data-slot=progress-indicator]]:bg-[#0F7A6C]"
            />
          </CardContent>
        </Card>

        {/* Nagpur Stamps */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <h2 className="flex items-center gap-2 text-xs font-bold text-foreground">
              <Award className="h-4 w-4 text-[#B33A62]" />
              <span>City Stamps</span>
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {NAGPUR_PASSPORT_STAMPS.map((stamp) => {
                const meta = CATEGORY_META[stamp.category];
                const { Icon } = meta;
                const unlocked =
                  stamp.id === 'stamp-poha'
                    ? foodExplorationCount >= 3
                    : stamp.id === 'stamp-heritage'
                      ? cultureExplored
                      : stamp.earned;
                const current =
                  stamp.id === 'stamp-poha'
                    ? foodExplorationCount
                    : stamp.id === 'stamp-heritage'
                      ? cultureExplored
                        ? 1
                        : 0
                      : stamp.progressCurrent;

                return (
                  <div
                    key={stamp.id}
                    className={`rounded-xl border p-3 ${
                      unlocked
                        ? 'border-[#0F7A6C]/30 bg-[#0F7A6C]/6'
                        : 'border-border bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${meta.softBg} ${meta.textClass}`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <Badge
                        variant={unlocked ? 'default' : 'secondary'}
                        className={`rounded-md text-[10px] font-semibold ${
                          unlocked
                            ? 'bg-[#0F7A6C] text-white'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {unlocked
                          ? 'Earned'
                          : `${current}/${stamp.progressTarget}`}
                      </Badge>
                    </div>
                    <p className="mt-2.5 text-xs font-semibold text-foreground">
                      {stamp.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                      {stamp.subtitle}
                    </p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Recent Check-Ins */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-[#0F7A6C]" />
                <span>Recent Check-Ins</span>
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                1h privacy delay active
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {checkedSpots.map((spot) => (
                <Button
                  key={spot.id}
                  type="button"
                  size="xs"
                  variant="outline"
                  onClick={() => onJumpToPlace(spot.id)}
                  className="h-7 rounded-md border-[#0F7A6C]/25 bg-[#0F7A6C]/8 px-2.5 text-xs font-medium text-[#0B6156] hover:bg-[#0F7A6C]/15"
                >
                  {spot.title}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Saved Spots */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <Bookmark className="h-4 w-4 text-[#B33A62]" />
                <span>Saved Spots</span>
              </h2>
              <span className="text-xs font-medium text-muted-foreground">
                {savedSpots.length}
              </span>
            </div>

            {savedSpots.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Save any Nagpur spot from the map to keep it here.
              </p>
            ) : (
              <div className="mt-3 divide-y divide-border">
                {savedSpots.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => onJumpToPlace(spot.id)}
                    className="flex w-full items-center gap-3 py-2.5 text-left transition first:pt-0 last:pb-0 hover:bg-muted/40"
                  >
                    <SmartImage
                      src={spot.imageUrl}
                      fallbackSrc={spot.fallbackImageUrl}
                      alt={spot.title}
                      className="h-11 w-14 shrink-0 rounded-lg border border-border"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {spot.title}
                      </p>
                      <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                        <MapPin className="h-3 w-3 text-[#D9561F]" />
                        {spot.areaName}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-[#0F7A6C]">
                      View
                    </span>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Private Memories */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <h2 className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <Camera className="h-4 w-4 text-[#D9561F]" />
              <span>Your Memories</span>
            </h2>
            <div className="mt-3 space-y-2.5">
              {ownMemories.map((mom) => {
                const meta = CATEGORY_META[mom.category];
                return (
                  <div
                    key={mom.id}
                    className="flex items-center gap-3 rounded-lg border border-border/60 bg-muted/35 p-2.5"
                  >
                    <SmartImage
                      src={mom.imageDataUrl}
                      fallbackSrc={
                        mom.fallbackImageUrl ??
                        buildMomentBackdropSvg(
                          mom.placeTitle,
                          mom.areaName,
                          meta.colorHex,
                          '#2E2A5B',
                          'NGP',
                        )
                      }
                      alt={mom.placeTitle}
                      className="h-12 w-16 shrink-0 rounded-md border border-border"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {mom.placeTitle}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {mom.caption}
                      </p>
                      <p className="text-[10px] font-medium text-[#0B6156]">
                        {formatFreshness(mom.minutesAgo)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Privacy & Moderation Controls */}
        <Card className="rounded-xl py-0 shadow-xs">
          <CardContent className="p-4">
            <button
              type="button"
              onClick={() => setPrivacyOpen((v) => !v)}
              className="flex w-full items-center justify-between text-left"
            >
              <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <ShieldCheck className="h-4 w-4 text-[#0F7A6C]" />
                <span>Privacy, Safety &amp; Moderation</span>
              </span>
              {privacyOpen ? (
                <ChevronUp className="h-4 w-4 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              )}
            </button>

            {privacyOpen && (
              <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
                <p>
                  • No background tracking—location is checked only when you tap
                  Check In.
                </p>
                <p>
                  • Photos are resized in browser canvas to strip camera GPS
                  metadata.
                </p>
                <p>
                  • India IT Rules &amp; DPDP ready: 2h/3h takedown logging and
                  full account deletion.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    type="button"
                    size="xs"
                    onClick={onOpenModerationDemo}
                    className="h-7 rounded-md px-3 text-xs font-medium"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>Moderation Queue</span>
                  </Button>
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => setDeleteToast(true)}
                    className="h-7 rounded-md border-[#B33A62]/30 px-3 text-xs font-medium text-[#962B4E]"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    <span>Delete Account</span>
                  </Button>
                </div>
                {deleteToast && (
                  <Alert className="rounded-lg bg-amber-50 text-amber-900">
                    <AlertDescription className="text-[11px] font-medium text-amber-900">
                      Account deletion workflow executes cleanly via Supabase
                      Auth &amp; Storage in the live release.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            <Separator className="my-3" />

            <Button
              type="button"
              variant="outline"
              onClick={onResetDemo}
              className="h-9 w-full rounded-lg text-xs font-medium text-muted-foreground"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Local Preview Data</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
