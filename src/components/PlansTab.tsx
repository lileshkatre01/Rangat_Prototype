import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Lock,
  MapPin,
  MessageSquareShare,
  Plus,
} from 'lucide-react';
import type {
  DiscoveryItem,
  PlanItem,
  PlanReplyStatus,
} from '../types/rangat';

interface PlansTabProps {
  plans: PlanItem[];
  spots: DiscoveryItem[];
  preselectedSpotId: string | null;
  onClearPreselectedSpot: () => void;
  onCreatePlan: (plan: PlanItem) => void;
  onUpdateMyReply: (
    planId: string,
    status: PlanReplyStatus,
    noteChip: string,
  ) => void;
  onJumpToPlace: (placeId: string) => void;
  onOpenFestivalTeaser: () => void;
}

const NOTE_CHIPS = ['On time', 'Bringing 2-wheeler', '15m late'];

function makeShareCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function buildWhatsAppMessage(plan: PlanItem): string {
  const inCount = plan.replies.filter((r) => r.status === 'in').length;
  return [
    `*Rangat Plan:* ${plan.title}`,
    `Where: ${plan.placeTitle} (${plan.areaName})`,
    `Meet point: ${plan.meetPoint}`,
    `When: ${plan.meetTimeLabel} · Budget: ${plan.budgetLabel}`,
    `Crew Lock: ${inCount}/${plan.minCrew} In`,
    `Vote In / Maybe / Out: https://rangat.nagpur.app/#/plan/${plan.shareCode}`,
  ].join('\n');
}

export function PlansTab({
  plans,
  spots,
  preselectedSpotId,
  onClearPreselectedSpot,
  onCreatePlan,
  onUpdateMyReply,
  onJumpToPlace,
  onOpenFestivalTeaser,
}: PlansTabProps) {
  const [composerOpen, setComposerOpen] = useState(Boolean(preselectedSpotId));
  const [spotId, setSpotId] = useState(
    preselectedSpotId ?? spots[0]?.id ?? 'ngp-futala-chaupati',
  );
  const [title, setTitle] = useState('');
  const [meetPoint, setMeetPoint] = useState('Main Gate / Corner Chai Stall');
  const [meetTimeLabel, setMeetTimeLabel] = useState('Today · 6:30 PM');
  const [budgetLabel, setBudgetLabel] = useState('~₹100');
  const [minCrew, setMinCrew] = useState(3);
  const [copiedPlanId, setCopiedPlanId] = useState<string | null>(null);
  const [previewWhatsappId, setPreviewWhatsappId] = useState<string | null>(
    null,
  );
  const [selectedNoteChip, setSelectedNoteChip] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    if (preselectedSpotId) {
      setSpotId(preselectedSpotId);
      setComposerOpen(true);
    }
  }, [preselectedSpotId]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const chosen = spots.find((s) => s.id === spotId) ?? spots[0];
    const planTitle =
      title.trim() || `Meetup at ${chosen?.title ?? 'Nagpur Spot'}`;

    const newPlan: PlanItem = {
      id: `plan-${Date.now()}`,
      shareCode: makeShareCode(),
      title: planTitle,
      placeId: chosen?.id,
      placeTitle: chosen?.title ?? 'Nagpur Spot',
      areaName: chosen?.areaName ?? 'Nagpur',
      meetPoint: meetPoint.trim() || 'Main Entrance',
      meetTimeLabel: meetTimeLabel.trim() || 'Today · Evening',
      budgetLabel,
      minCrew,
      creatorName: 'Aarav (You)',
      createdMinutesAgo: 0,
      replies: [
        {
          id: `rep-${Date.now()}`,
          userName: 'Aarav (You)',
          status: 'in',
          noteChip: 'On time',
        },
      ],
      isSampleData: true,
    };

    onCreatePlan(newPlan);
    setTitle('');
    setComposerOpen(false);
    onClearPreselectedSpot();
  };

  const handleCopyInvite = async (plan: PlanItem) => {
    const text = buildWhatsAppMessage(plan);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setPreviewWhatsappId(plan.id);
    }
    setCopiedPlanId(plan.id);
    window.setTimeout(() => setCopiedPlanId(null), 2200);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50/70">
      <header className="shrink-0 border-b border-slate-200/80 bg-white px-4 pb-3.5 pt-4">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#18172B]">
                Group Plans
              </h1>
              <p className="text-xs text-slate-500">
                Lock plans fast and share straight into WhatsApp
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setComposerOpen((prev) => !prev);
                if (composerOpen) onClearPreselectedSpot();
              }}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#2E2A5B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#232049]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{composerOpen ? 'Close' : 'New Plan'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenFestivalTeaser}
            className="mt-3 flex w-full items-center justify-between rounded-2xl bg-[#D9561F]/10 px-3.5 py-2.5 text-left text-xs font-bold text-[#B24112] transition hover:bg-[#D9561F]/16"
          >
            <span className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#D9561F]" />
              <span>Ram Navami Shobha Yatra Live Guide</span>
            </span>
            <span className="text-xs font-extrabold">Open Guide</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto max-w-2xl space-y-4">
          {composerOpen && (
            <form
              onSubmit={handleSubmit}
              className="space-y-3 rounded-3xl border border-[#2E2A5B]/20 bg-white p-5 shadow-md"
            >
              <h2 className="text-sm font-extrabold text-[#18172B]">
                Create a Meetup Card
              </h2>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500">
                  Nagpur Spot or Event
                </label>
                <select
                  value={spotId}
                  onChange={(e) => setSpotId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#18172B]"
                >
                  {spots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.areaName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500">
                  Plan Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Post-lab chai & sunset walk"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Meet Point
                  </label>
                  <input
                    type="text"
                    value={meetPoint}
                    onChange={(e) => setMeetPoint(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Time
                  </label>
                  <input
                    type="text"
                    value={meetTimeLabel}
                    onChange={(e) => setMeetTimeLabel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Budget Estimate
                  </label>
                  <select
                    value={budgetLabel}
                    onChange={(e) => setBudgetLabel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="Free">Free</option>
                    <option value="~₹100">~₹100</option>
                    <option value="~₹250">~₹250</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Crew Lock
                  </label>
                  <select
                    value={minCrew}
                    onChange={(e) => setMinCrew(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value={2}>Confirm at 2+ going</option>
                    <option value={3}>Confirm at 3+ going</option>
                    <option value={4}>Confirm at 4+ going</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-[#0F7A6C] py-3 text-xs font-bold text-white hover:bg-[#0c6559]"
              >
                Create Plan Card
              </button>
            </form>
          )}

          {plans.map((plan) => {
            const inReplies = plan.replies.filter((r) => r.status === 'in');
            const maybeReplies = plan.replies.filter(
              (r) => r.status === 'maybe',
            );
            const isConfirmed = inReplies.length >= plan.minCrew;
            const pct = Math.min(100, (inReplies.length / plan.minCrew) * 100);
            const myReply = plan.replies.find((r) =>
              r.userName.includes('(You)'),
            );
            const currentNote =
              selectedNoteChip[plan.id] ?? myReply?.noteChip ?? 'On time';
            const isCopied = copiedPlanId === plan.id;
            const showingWhatsapp = previewWhatsappId === plan.id;

            return (
              <article
                key={plan.id}
                className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      isConfirmed
                        ? 'bg-[#0F7A6C]/12 text-[#0B6156]'
                        : 'bg-[#D9561F]/12 text-[#B24112]'
                    }`}
                  >
                    {isConfirmed ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Lock className="h-3.5 w-3.5" />
                    )}
                    {isConfirmed
                      ? `Plan on · ${inReplies.length}/${plan.minCrew} going`
                      : `Waiting for ${plan.minCrew - inReplies.length} more (${inReplies.length}/${plan.minCrew})`}
                  </span>
                  <span className="font-mono text-[11px] font-semibold text-slate-400">
                    #{plan.shareCode}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isConfirmed ? 'bg-[#0F7A6C]' : 'bg-[#D9561F]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <h3 className="mt-3 text-base font-extrabold text-[#18172B]">
                  {plan.title}
                </h3>

                <button
                  type="button"
                  disabled={!plan.placeId}
                  onClick={() => plan.placeId && onJumpToPlace(plan.placeId)}
                  className="mt-1 flex items-center gap-1.5 text-left text-xs font-semibold text-[#2E2A5B] hover:underline"
                >
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9561F]" />
                  <span>
                    {plan.placeTitle} · {plan.areaName}
                  </span>
                </button>

                <div className="mt-3 grid grid-cols-2 gap-3 border-y border-slate-100 py-3 text-xs">
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Meet point
                    </span>
                    <span className="font-semibold text-[#18172B]">
                      {plan.meetPoint}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Time &amp; Budget
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#18172B]">
                      <Clock className="h-3.5 w-3.5 text-[#0F7A6C]" />
                      {plan.meetTimeLabel} · {plan.budgetLabel}
                    </span>
                  </div>
                </div>

                {/* Avatar Stack & Friend Status */}
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-2">
                      {plan.replies.map((rep) => {
                        const initials = rep.userName
                          .replace(' (You)', '')
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0] ?? '')
                          .join('')
                          .toUpperCase();
                        return (
                          <span
                            key={rep.id}
                            title={`${rep.userName}: ${rep.status}`}
                            className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-bold text-white ${
                              rep.status === 'in'
                                ? 'bg-[#0F7A6C]'
                                : rep.status === 'maybe'
                                  ? 'bg-amber-500'
                                  : 'bg-slate-400'
                            }`}
                          >
                            {initials}
                          </span>
                        );
                      })}
                    </div>
                    <span className="text-xs font-medium text-slate-600">
                      {inReplies.length} going
                      {maybeReplies.length > 0
                        ? `, ${maybeReplies.length} maybe`
                        : ''}
                    </span>
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {plan.replies.map((rep) => (
                    <span
                      key={rep.id}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        rep.status === 'in'
                          ? 'bg-slate-100 text-[#18172B]'
                          : rep.status === 'maybe'
                            ? 'bg-amber-50 text-amber-900'
                            : 'bg-slate-100 text-slate-400 line-through'
                      }`}
                    >
                      {rep.userName}
                      {rep.noteChip && rep.status !== 'out'
                        ? ` · ${rep.noteChip}`
                        : ''}
                    </span>
                  ))}
                </div>

                {/* RSVP Controls */}
                <div className="mt-3.5 border-t border-slate-100 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Your RSVP
                    </span>
                    <div className="flex gap-1">
                      {NOTE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setSelectedNoteChip((prev) => ({
                              ...prev,
                              [plan.id]: chip,
                            }));
                            if (myReply) {
                              onUpdateMyReply(plan.id, myReply.status, chip);
                            }
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition ${
                            currentNote === chip
                              ? 'bg-[#2E2A5B] text-white'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          status: 'in',
                          label: 'In',
                          activeCls: 'bg-[#0F7A6C] text-white',
                        },
                        {
                          status: 'maybe',
                          label: 'Maybe',
                          activeCls: 'bg-amber-500 text-white',
                        },
                        {
                          status: 'out',
                          label: 'Out',
                          activeCls: 'bg-slate-600 text-white',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = myReply?.status === opt.status;
                      return (
                        <button
                          key={opt.status}
                          type="button"
                          onClick={() =>
                            onUpdateMyReply(plan.id, opt.status, currentNote)
                          }
                          className={`rounded-xl py-2 text-xs font-bold transition ${
                            active
                              ? opt.activeCls
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* WhatsApp Actions */}
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyInvite(plan)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#18172B] py-2.5 text-xs font-bold text-white transition hover:bg-[#2E2A5B]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Copied for WhatsApp</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy WhatsApp Invite</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewWhatsappId(showingWhatsapp ? null : plan.id)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold text-[#0B6156] hover:bg-slate-50"
                  >
                    <MessageSquareShare className="h-3.5 w-3.5" />
                    <span>Preview</span>
                  </button>
                </div>

                {showingWhatsapp && (
                  <pre className="mt-3 whitespace-pre-wrap rounded-2xl border border-emerald-200 bg-[#E7FCEB] p-3.5 font-sans text-xs leading-relaxed text-emerald-950">
                    {buildWhatsAppMessage(plan)}
                  </pre>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
