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
    <div className="flex flex-1 flex-col overflow-y-auto bg-slate-50/70 p-3.5 sm:p-5">
      <div className="mx-auto w-full max-w-2xl space-y-4">
        {/* Passport Header */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#2E2A5B] via-[#282452] to-[#1D1B38] p-5 text-white shadow-md">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3.5">
              <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-[#D9561F] text-base font-extrabold text-white">
                AK
              </span>
              <div>
                <h1 className="text-lg font-extrabold">Aarav Kulkarni</h1>
                <p className="text-xs text-white/75">
                  Nagpur Passport · 18+ Member
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-white/95 px-2.5 py-1.5 shadow-xs">
              <img
                src="./rangat-logo.png"
                alt="Rangat"
                className="h-5 w-auto object-contain"
              />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 divide-x divide-white/15 border-t border-white/15 pt-4 text-center">
            <div>
              <span className="block text-lg font-extrabold">
                {stampsEarnedCount}/{NAGPUR_PASSPORT_STAMPS.length}
              </span>
              <span className="text-[11px] text-white/75">Stamps</span>
            </div>
            <div>
              <span className="block text-lg font-extrabold">
                {checkedSpots.length}
              </span>
              <span className="text-[11px] text-white/75">Check-ins</span>
            </div>
            <div>
              <span className="block text-lg font-extrabold">
                {savedSpots.length}
              </span>
              <span className="text-[11px] text-white/75">Saved</span>
            </div>
          </div>
        </section>

        {/* Monthly Challenge */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
              <Target className="h-4 w-4 text-[#D9561F]" />
              <span>Monthly Exploration Challenge</span>
            </h2>
            <span className="text-xs font-bold text-[#0F7A6C]">
              {foodExplorationCount} / 3
            </span>
          </div>
          <p className="mt-1.5 text-sm font-bold text-[#18172B]">
            Try 3 local Nagpur food spots
          </p>
          <p className="text-xs text-slate-500">
            Check in at any street stall or local spot—no minimum spend needed.
          </p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0F7A6C] transition-all duration-300"
              style={{ width: `${(foodExplorationCount / 3) * 100}%` }}
            />
          </div>
        </section>

        {/* Nagpur Stamps */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <h2 className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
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
                  className={`rounded-2xl border p-3 ${
                    unlocked
                      ? 'border-[#0F7A6C]/30 bg-[#0F7A6C]/6'
                      : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-xl ${meta.softBg} ${meta.textClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        unlocked
                          ? 'bg-[#0F7A6C] text-white'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {unlocked
                        ? 'Earned'
                        : `${current}/${stamp.progressTarget}`}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs font-bold text-[#18172B]">
                    {stamp.title}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
                    {stamp.subtitle}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Check-Ins */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
              <CheckCircle2 className="h-4 w-4 text-[#0F7A6C]" />
              <span>Recent Check-Ins</span>
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              1h privacy delay active
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {checkedSpots.map((spot) => (
              <button
                key={spot.id}
                type="button"
                onClick={() => onJumpToPlace(spot.id)}
                className="rounded-full bg-[#0F7A6C]/10 px-3 py-1.5 text-xs font-semibold text-[#0B6156] hover:bg-[#0F7A6C]/18"
              >
                {spot.title}
              </button>
            ))}
          </div>
        </section>

        {/* Saved Spots */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
              <Bookmark className="h-4 w-4 text-[#B33A62]" />
              <span>Saved Spots</span>
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {savedSpots.length}
            </span>
          </div>

          {savedSpots.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              Save any Nagpur spot from the map to keep it here.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {savedSpots.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => onJumpToPlace(spot.id)}
                  className="flex w-full items-center gap-3 py-2.5 text-left transition hover:bg-slate-50 first:pt-0 last:pb-0"
                >
                  <SmartImage
                    src={spot.imageUrl}
                    fallbackSrc={spot.fallbackImageUrl}
                    alt={spot.title}
                    className="h-11 w-14 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#18172B]">
                      {spot.title}
                    </p>
                    <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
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
        </section>

        {/* Private Memories */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <h2 className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
            <Camera className="h-4 w-4 text-[#D9561F]" />
            <span>Your Memories</span>
          </h2>
          <div className="mt-3 space-y-2.5">
            {ownMemories.map((mom) => {
              const meta = CATEGORY_META[mom.category];
              return (
                <div
                  key={mom.id}
                  className="flex items-center gap-3 rounded-2xl bg-slate-50 p-2.5"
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
                    className="h-12 w-16 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[#18172B]">
                      {mom.placeTitle}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {mom.caption}
                    </p>
                    <p className="text-[10px] font-semibold text-[#0B6156]">
                      {formatFreshness(mom.minutesAgo)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Privacy & Moderation Controls */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <button
            type="button"
            onClick={() => setPrivacyOpen((v) => !v)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="flex items-center gap-2 text-xs font-bold text-[#18172B]">
              <ShieldCheck className="h-4 w-4 text-[#0F7A6C]" />
              <span>Privacy, Safety &amp; Moderation</span>
            </span>
            {privacyOpen ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {privacyOpen && (
            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-600">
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
                <button
                  type="button"
                  onClick={onOpenModerationDemo}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#2E2A5B] px-3.5 py-1.5 text-xs font-bold text-white"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Moderation Queue</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteToast(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#B33A62]/30 px-3.5 py-1.5 text-xs font-bold text-[#962B4E]"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Delete Account</span>
                </button>
              </div>
              {deleteToast && (
                <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] font-medium text-amber-900">
                  Account deletion workflow executes cleanly via Supabase Auth
                  &amp; Storage in the live release.
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onResetDemo}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Local Preview Data</span>
          </button>
        </section>
      </div>
    </div>
  );
}
