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
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
} from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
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
  embedded?: boolean;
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
  embedded = false,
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
    <div
      className={
        embedded
          ? 'space-y-4'
          : 'flex flex-1 flex-col overflow-hidden bg-muted/40'
      }
    >
      {embedded ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Shared Nagpur Crew Plans
            </h2>
            <p className="text-[11px] text-muted-foreground">
              1-tap RSVP or drop a live plan card for your club
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              setComposerOpen((prev) => !prev);
              if (composerOpen) onClearPreselectedSpot();
            }}
            className="h-8 rounded-lg px-3 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{composerOpen ? 'Close' : 'New Plan'}</span>
          </Button>
        </div>
      ) : (
        <header className="shrink-0 border-b border-border bg-background px-4 pb-3.5 pt-4">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-foreground">
                  Group Plans
                </h1>
                <p className="text-xs text-muted-foreground">
                  Lock plans fast and share straight into WhatsApp
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setComposerOpen((prev) => !prev);
                  if (composerOpen) onClearPreselectedSpot();
                }}
                className="h-8 rounded-lg px-3 text-xs font-medium"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{composerOpen ? 'Close' : 'New Plan'}</span>
              </Button>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={onOpenFestivalTeaser}
              className="mt-3 h-9 w-full justify-between rounded-lg border-[#D9561F]/25 bg-[#D9561F]/8 px-3 text-xs font-medium text-[#B24112] hover:bg-[#D9561F]/14"
            >
              <span className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[#D9561F]" />
                <span>Ram Navami Shobha Yatra Live Guide</span>
              </span>
              <span className="text-xs font-semibold">Open Guide</span>
            </Button>
          </div>
        </header>
      )}

      <div className={embedded ? '' : 'flex-1 overflow-y-auto p-3.5 sm:p-5'}>
        <div className={embedded ? 'space-y-4' : 'mx-auto max-w-2xl space-y-4'}>
          {composerOpen && (
            <Card className="rounded-xl border-primary/25 py-0 shadow-sm">
              <CardContent className="p-5">
                <form onSubmit={handleSubmit} className="space-y-3">
                  <h2 className="text-sm font-semibold text-foreground">
                    Create a Meetup Card
                  </h2>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">
                      Nagpur Spot or Event
                    </Label>
                    <Select
                      value={spotId}
                      onValueChange={(v) => v && setSpotId(v)}
                    >
                      <SelectTrigger className="h-10 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                        <SelectValue>
                          {(() => {
                            const found = spots.find((s) => s.id === spotId);
                            return found
                              ? `${found.title} (${found.areaName})`
                              : spotId;
                          })()}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {spots.map((s) => (
                          <SelectItem
                            key={s.id}
                            value={s.id}
                            className="text-xs"
                          >
                            {s.title} ({s.areaName})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] font-semibold text-muted-foreground">
                      Plan Title
                    </Label>
                    <Input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Post-lab chai & sunset walk"
                      className="h-10 rounded-xl bg-muted/50 text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Meet Point
                      </Label>
                      <Input
                        type="text"
                        value={meetPoint}
                        onChange={(e) => setMeetPoint(e.target.value)}
                        className="h-9 rounded-xl bg-muted/50 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Time
                      </Label>
                      <Input
                        type="text"
                        value={meetTimeLabel}
                        onChange={(e) => setMeetTimeLabel(e.target.value)}
                        className="h-9 rounded-xl bg-muted/50 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Budget Estimate
                      </Label>
                      <Select
                        value={budgetLabel}
                        onValueChange={(v) => v && setBudgetLabel(v)}
                      >
                        <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                          <SelectValue>{budgetLabel}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Free" className="text-xs">
                            Free
                          </SelectItem>
                          <SelectItem value="~₹100" className="text-xs">
                            ~₹100
                          </SelectItem>
                          <SelectItem value="~₹250" className="text-xs">
                            ~₹250
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px] font-semibold text-muted-foreground">
                        Crew Lock
                      </Label>
                      <Select
                        value={String(minCrew)}
                        onValueChange={(v) => v && setMinCrew(Number(v))}
                      >
                        <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                          <SelectValue>{`Confirm at ${minCrew}+ going`}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2" className="text-xs">
                            Confirm at 2+ going
                          </SelectItem>
                          <SelectItem value="3" className="text-xs">
                            Confirm at 3+ going
                          </SelectItem>
                          <SelectItem value="4" className="text-xs">
                            Confirm at 4+ going
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    type="submit"
                    className="h-10 w-full rounded-xl bg-[#0F7A6C] text-xs font-bold text-white hover:bg-[#0c6559]"
                  >
                    Create Plan Card
                  </Button>
                </form>
              </CardContent>
            </Card>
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
              <Card key={plan.id} className="rounded-xl py-0 shadow-xs">
                <CardContent className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant="secondary"
                      className={`h-6 gap-1.5 rounded-md px-2 text-[11px] font-semibold ${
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
                    </Badge>
                    <Badge variant="outline" className="rounded-md font-mono text-[10px]">
                      #{plan.shareCode}
                    </Badge>
                  </div>

                  <Progress
                    value={pct}
                    className={`mt-2.5 *:data-[slot=progress-track]:h-1.5 ${
                      isConfirmed
                        ? '[&_[data-slot=progress-indicator]]:bg-[#0F7A6C]'
                        : '[&_[data-slot=progress-indicator]]:bg-[#D9561F]'
                    }`}
                  />

                  <h3 className="mt-3 text-base font-extrabold text-foreground">
                    {plan.title}
                  </h3>

                  <button
                    type="button"
                    disabled={!plan.placeId}
                    onClick={() => plan.placeId && onJumpToPlace(plan.placeId)}
                    className="mt-1 flex items-center gap-1.5 text-left text-xs font-semibold text-primary hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D9561F]" />
                    <span>
                      {plan.placeTitle} · {plan.areaName}
                    </span>
                  </button>

                  <Separator className="my-3" />

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Meet point
                      </span>
                      <span className="font-semibold text-foreground">
                        {plan.meetPoint}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Time &amp; Budget
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-foreground">
                        <Clock className="h-3.5 w-3.5 text-[#0F7A6C]" />
                        {plan.meetTimeLabel} · {plan.budgetLabel}
                      </span>
                    </div>
                  </div>

                  <Separator className="my-3" />

                  {/* Shadcn AvatarGroup */}
                  <div className="flex items-center gap-2.5">
                    <AvatarGroup>
                      {plan.replies.map((rep) => {
                        const initials = rep.userName
                          .replace(' (You)', '')
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0] ?? '')
                          .join('')
                          .toUpperCase();
                        return (
                          <Avatar key={rep.id} size="sm">
                            <AvatarFallback
                              className={`text-[10px] font-bold text-white ${
                                rep.status === 'in'
                                  ? 'bg-[#0F7A6C]'
                                  : rep.status === 'maybe'
                                    ? 'bg-amber-500'
                                    : 'bg-slate-400'
                              }`}
                            >
                              {initials}
                            </AvatarFallback>
                          </Avatar>
                        );
                      })}
                    </AvatarGroup>
                    <span className="text-xs font-medium text-muted-foreground">
                      {inReplies.length} going
                      {maybeReplies.length > 0
                        ? `, ${maybeReplies.length} maybe`
                        : ''}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {plan.replies.map((rep) => (
                      <Badge
                        key={rep.id}
                        variant="secondary"
                        className={`text-[11px] font-semibold ${
                          rep.status === 'maybe'
                            ? 'bg-amber-50 text-amber-900'
                            : rep.status === 'out'
                              ? 'text-muted-foreground line-through'
                              : ''
                        }`}
                      >
                        {rep.userName}
                        {rep.noteChip && rep.status !== 'out'
                          ? ` · ${rep.noteChip}`
                          : ''}
                      </Badge>
                    ))}
                  </div>

                  <Separator className="my-3" />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      Your RSVP
                    </span>
                    <div className="flex gap-1">
                      {NOTE_CHIPS.map((chip) => (
                        <Button
                          key={chip}
                          type="button"
                          size="xs"
                          variant={
                            currentNote === chip ? 'default' : 'outline'
                          }
                          onClick={() => {
                            setSelectedNoteChip((prev) => ({
                              ...prev,
                              [plan.id]: chip,
                            }));
                            if (myReply) {
                              onUpdateMyReply(plan.id, myReply.status, chip);
                            }
                          }}
                          className="h-6 rounded-md px-2 text-[10px] font-medium"
                        >
                          {chip}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          status: 'in',
                          label: 'In',
                          activeCls:
                            'bg-[#0F7A6C] text-white hover:bg-[#0c6559]',
                        },
                        {
                          status: 'maybe',
                          label: 'Maybe',
                          activeCls:
                            'bg-amber-500 text-white hover:bg-amber-600',
                        },
                        {
                          status: 'out',
                          label: 'Out',
                          activeCls:
                            'bg-slate-600 text-white hover:bg-slate-700',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = myReply?.status === opt.status;
                      return (
                        <Button
                          key={opt.status}
                          type="button"
                          variant={active ? 'default' : 'outline'}
                          onClick={() =>
                            onUpdateMyReply(plan.id, opt.status, currentNote)
                          }
                          className={`h-8 rounded-lg text-xs font-medium ${
                            active ? opt.activeCls : ''
                          }`}
                        >
                          {opt.label}
                        </Button>
                      );
                    })}
                  </div>

                  <div className="mt-3 flex gap-2">
                    <Button
                      type="button"
                      onClick={() => void handleCopyInvite(plan)}
                      className="h-9 flex-1 rounded-lg text-xs font-medium"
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
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setPreviewWhatsappId(showingWhatsapp ? null : plan.id)
                      }
                      className="h-9 rounded-lg px-3.5 text-xs font-medium text-[#0B6156]"
                    >
                      <MessageSquareShare className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </Button>
                  </div>

                  {showingWhatsapp && (
                    <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-emerald-200 bg-[#E7FCEB] p-3.5 font-sans text-xs leading-relaxed text-emerald-950">
                      {buildWhatsAppMessage(plan)}
                    </pre>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
