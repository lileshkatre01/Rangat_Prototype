import { useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  MapPin,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import type { Category, MomentItem } from '../types/rangat';
import { formatFreshness } from '../utils/geo';
import { buildMomentBackdropSvg } from '../utils/imageStrip';
import { ALL_CATEGORIES, CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface FeedTabProps {
  moments: MomentItem[];
  cheeredIds: string[];
  savedPlaceIds: string[];
  onToggleCheer: (momentId: string) => void;
  onToggleSavePlace: (placeId: string) => void;
  onJumpToPlace: (placeId: string) => void;
  onOpenAddMoment: () => void;
  onReportMoment: (momentId: string, title: string) => void;
}

export function FeedTab({
  moments,
  cheeredIds,
  savedPlaceIds,
  onToggleCheer,
  onToggleSavePlace,
  onJumpToPlace,
  onOpenAddMoment,
  onReportMoment,
}: FeedTabProps) {
  const [filterCat, setFilterCat] = useState<Category | 'all'>('all');

  const activeMoments = moments.filter(
    (m) => m.moderationStatus !== 'hidden',
  );
  const visibleMoments =
    filterCat === 'all'
      ? activeMoments
      : activeMoments.filter((m) => m.category === filterCat);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-muted/40">
      <header className="shrink-0 border-b border-border bg-background px-4 pb-3 pt-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Moments in Nagpur
            </h1>
            <p className="text-xs text-muted-foreground">
              Live check-ins, runs &amp; selfies from the last 24 hours
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={onOpenAddMoment}
            className="h-8 rounded-lg bg-[#D9561F] px-3 text-xs font-medium text-white hover:bg-[#c24a18]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Share Moment</span>
          </Button>
        </div>

        <div className="no-scrollbar mx-auto mt-3 flex max-w-2xl items-center gap-1.5 overflow-x-auto pb-0.5">
          <Button
            type="button"
            size="xs"
            variant={filterCat === 'all' ? 'default' : 'outline'}
            onClick={() => setFilterCat('all')}
            className="h-7 rounded-md px-2.5 text-xs font-medium"
          >
            All ({activeMoments.length})
          </Button>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const { Icon } = meta;
            const active = filterCat === cat;
            return (
              <Button
                key={cat}
                type="button"
                size="xs"
                variant={active ? 'default' : 'outline'}
                onClick={() => setFilterCat(cat)}
                className="h-7 gap-1.5 rounded-md px-2.5 text-xs font-medium"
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
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto max-w-2xl space-y-4">
          {visibleMoments.length === 0 ? (
            <Card className="rounded-xl p-8 text-center shadow-xs">
              <p className="text-sm font-semibold text-foreground">
                No moments in this category yet
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Be the first to share what it feels like right now.
              </p>
              <Button
                type="button"
                size="sm"
                onClick={onOpenAddMoment}
                className="mx-auto mt-4 rounded-lg px-4 text-xs font-medium"
              >
                Post a Moment
              </Button>
            </Card>
          ) : (
            visibleMoments.map((moment) => {
              const meta = CATEGORY_META[moment.category];
              const { Icon } = meta;
              const cheered = cheeredIds.includes(moment.id);
              const saved =
                moment.placeId !== undefined &&
                savedPlaceIds.includes(moment.placeId);
              const initials = moment.userName
                .split(' ')
                .slice(0, 2)
                .map((part) => part[0] ?? '')
                .join('')
                .toUpperCase();

              return (
                <Card
                  key={moment.id}
                  className="gap-0 overflow-hidden rounded-xl border border-border py-0 shadow-xs transition hover:shadow-sm"
                >
                  <CardHeader className="flex flex-row items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="size-9">
                        <AvatarFallback className="bg-primary text-xs font-bold text-primary-foreground">
                          {initials}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-foreground">
                            {moment.userName}
                          </span>
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A6C]" />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {formatFreshness(moment.minutesAgo)} ·{' '}
                          {moment.expiresInHours}h left
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant="secondary"
                      className={`${meta.softBg} ${meta.textClass}`}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </Badge>
                  </CardHeader>

                  {/* Photo */}
                  <div
                    className="relative h-64 cursor-pointer bg-slate-900 sm:h-72"
                    onDoubleClick={() => {
                      if (!cheered) onToggleCheer(moment.id);
                    }}
                  >
                    <SmartImage
                      src={moment.imageDataUrl}
                      fallbackSrc={
                        moment.fallbackImageUrl ??
                        buildMomentBackdropSvg(
                          moment.placeTitle,
                          moment.areaName,
                          meta.colorHex,
                          '#2E2A5B',
                          'NGP',
                        )
                      }
                      alt={`${moment.placeTitle} moment`}
                      className="h-full w-full"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 to-transparent" />
                    <button
                      type="button"
                      disabled={!moment.placeId}
                      onClick={() =>
                        moment.placeId && onJumpToPlace(moment.placeId)
                      }
                      className="absolute inset-x-4 bottom-3 flex min-w-0 items-center gap-1.5 text-left text-xs font-bold text-white hover:underline disabled:no-underline"
                    >
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9561F]" />
                      <span className="truncate">
                        {moment.placeTitle} · {moment.areaName}
                      </span>
                    </button>
                  </div>

                  <CardContent className="p-4 pb-3">
                    <p className="text-[13px] leading-relaxed text-foreground">
                      {moment.caption}
                    </p>
                    <p className="mt-2 text-xs font-medium text-muted-foreground">
                      {moment.crowd} · {moment.vibe} · {moment.wait}
                    </p>
                  </CardContent>

                  <Separator />

                  <CardFooter className="justify-between border-t border-border bg-muted/20 px-4 py-2">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={cheered ? 'secondary' : 'ghost'}
                        onClick={() => onToggleCheer(moment.id)}
                        className={`h-8 rounded-lg text-xs font-medium ${
                          cheered
                            ? 'bg-[#D9561F]/12 text-[#D9561F] hover:bg-[#D9561F]/20'
                            : ''
                        }`}
                      >
                        <Heart
                          className={`h-3.5 w-3.5 ${cheered ? 'fill-current' : ''}`}
                        />
                        <span>{moment.cheersCount}</span>
                      </Button>

                      {moment.placeId && (
                        <Button
                          type="button"
                          size="sm"
                          variant={saved ? 'secondary' : 'ghost'}
                          onClick={() => onToggleSavePlace(moment.placeId!)}
                          className={`h-8 rounded-lg text-xs font-medium ${
                            saved
                              ? 'bg-[#B33A62]/12 text-[#962B4E] hover:bg-[#B33A62]/20'
                              : ''
                          }`}
                        >
                          <Bookmark
                            className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`}
                          />
                          <span>{saved ? 'Saved' : 'Take me next time'}</span>
                        </Button>
                      )}
                    </div>

                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      onClick={() =>
                        onReportMoment(moment.id, moment.placeTitle)
                      }
                      title="Report content"
                      className="h-8 w-8 rounded-lg text-muted-foreground"
                    >
                      <Flag className="h-3.5 w-3.5" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
