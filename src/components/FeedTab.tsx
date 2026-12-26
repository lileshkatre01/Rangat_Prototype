import { useState } from 'react';
import {
  Bookmark,
  Flag,
  Heart,
  MapPin,
  Plus,
  ShieldCheck,
} from 'lucide-react';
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
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50/70">
      <header className="shrink-0 border-b border-slate-200/80 bg-white px-4 pb-3 pt-4">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-[#18172B]">
              Moments in Nagpur
            </h1>
            <p className="text-xs text-slate-500">
              Live check-ins &amp; photos from the last 24 hours
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddMoment}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#D9561F] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#c24a18]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Share Moment</span>
          </button>
        </div>

        <div className="no-scrollbar mx-auto mt-3 flex max-w-2xl items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setFilterCat('all')}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              filterCat === 'all'
                ? 'border-[#18172B] bg-[#18172B] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const { Icon } = meta;
            const active = filterCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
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
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto max-w-2xl space-y-5">
          {visibleMoments.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-bold text-[#18172B]">
                No moments in this category yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Be the first to share what it feels like right now.
              </p>
              <button
                type="button"
                onClick={onOpenAddMoment}
                className="mt-4 rounded-full bg-[#2E2A5B] px-5 py-2 text-xs font-bold text-white"
              >
                Post a Moment
              </button>
            </div>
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
                <article
                  key={moment.id}
                  className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs transition hover:shadow-md"
                >
                  {/* Author bar */}
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2E2A5B] text-xs font-bold text-white">
                        {initials}
                      </span>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#18172B]">
                            {moment.userName}
                          </span>
                          <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A6C]" />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {formatFreshness(moment.minutesAgo)} ·{' '}
                          {moment.expiresInHours}h left
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.softBg} ${meta.textClass}`}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                  </div>

                  {/* Edge-to-edge Photo */}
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

                  {/* Caption & Clean Reactions */}
                  <div className="p-4">
                    <p className="text-[13px] leading-relaxed text-[#18172B]">
                      {moment.caption}
                    </p>

                    <p className="mt-2 text-xs font-medium text-slate-500">
                      {moment.crowd} · {moment.vibe} · {moment.wait}
                    </p>

                    <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleCheer(moment.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                            cheered
                              ? 'bg-[#D9561F]/12 text-[#D9561F]'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${cheered ? 'fill-current' : ''}`}
                          />
                          <span>{moment.cheersCount}</span>
                        </button>

                        {moment.placeId && (
                          <button
                            type="button"
                            onClick={() => onToggleSavePlace(moment.placeId!)}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                              saved
                                ? 'bg-[#B33A62]/12 text-[#962B4E]'
                                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                            }`}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${saved ? 'fill-current' : ''}`}
                            />
                            <span>{saved ? 'Saved' : 'Take me next time'}</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onReportMoment(moment.id, moment.placeTitle)
                        }
                        title="Report content"
                        className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
