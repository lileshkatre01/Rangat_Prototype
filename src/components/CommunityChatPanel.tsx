import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CalendarPlus,
  Check,
  MapPin,
  Send,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type {
  CommunityChatMessage,
  CommunityGroup,
  DiscoveryItem,
} from '../types/rangat';
import { formatFreshness } from '../utils/geo';
import { COMMUNITY_TYPE_META } from './CommunityMeta';

interface CommunityChatPanelProps {
  groups: CommunityGroup[];
  activeGroupId: string;
  joinedClubIds: string[];
  messages: CommunityChatMessage[];
  spots: DiscoveryItem[];
  onSelectGroup: (groupId: string) => void;
  onToggleJoin: (groupId: string) => void;
  onSendMessage: (
    groupId: string,
    text: string,
    attachedPlan?: CommunityChatMessage['attachedPlan'],
  ) => void;
  onTogglePlanJoin: (messageId: string) => void;
  onViewOnMap: (spotId: string) => void;
}

const QUICK_REPLIES = [
  'Count me in! Start point?',
  'Bringing 2-wheeler from Sitabuldi.',
  'Tarri poha after?',
];

const QUICK_PLAN_PRESETS = [
  {
    chipLabel: '🏃 Tomorrow 6 AM · Futala 5K',
    title: 'Sunrise 5K Loop · Futala Lake',
    spotId: 'ngp-futala-chaupati',
    fallbackPlace: 'Futala Lake & Chaupati (Futala)',
    meetTimeLabel: 'Tomorrow · 6:00 AM',
    chatIntro: 'Dropping a 1-tap sunrise 5K plan at Futala — tap Join Plan!',
  },
  {
    chipLabel: '🍲 Bhandara Open Now',
    title: 'Mahaprasad Bhandara Meetup',
    spotId: 'comm-mahaprasad-mahal',
    fallbackPlace: 'Mahal Seva Samiti Bhandara (Mahal)',
    meetTimeLabel: 'Serving Now · Till 4 PM',
    chatIntro: 'Bhandara is live right now in Mahal — who wants to go together?',
  },
  {
    chipLabel: '☕ 8 AM Tarri Poha',
    title: 'Post-Workout Tarri Poha Stop',
    spotId: 'ngp-kp-tarri-poha',
    fallbackPlace: 'Kasturchand Park (KP)',
    meetTimeLabel: 'Sat · 8:00 AM',
    chatIntro: 'Post-session tarri poha meetup — tap Join Plan!',
  },
];

export function CommunityChatPanel({
  groups,
  activeGroupId,
  joinedClubIds,
  messages,
  spots,
  onSelectGroup,
  onToggleJoin,
  onSendMessage,
  onTogglePlanJoin,
  onViewOnMap,
}: CommunityChatPanelProps) {
  const activeGroup =
    groups.find((g) => g.id === activeGroupId) ?? groups[0] ?? null;

  const [draftText, setDraftText] = useState('');
  const [planComposerOpen, setPlanComposerOpen] = useState(false);
  const [planTitle, setPlanTitle] = useState('');
  const [planSpotId, setPlanSpotId] = useState(spots[0]?.id ?? '');
  const [planTime, setPlanTime] = useState('Sun · 6:00 AM');

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const threadMessages = activeGroup
    ? messages
        .filter((m) => m.groupId === activeGroup.id)
        .slice()
        .sort((a, b) => b.minutesAgo - a.minutesAgo)
    : [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeGroup?.id, threadMessages.length]);

  if (!activeGroup) return null;

  const activeMeta = COMMUNITY_TYPE_META[activeGroup.type];
  const ActiveIcon = activeMeta.Icon;
  const isJoined = joinedClubIds.includes(activeGroup.id);

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    const cleanText = draftText.trim();
    if (!cleanText && !planComposerOpen) return;

    const spot = spots.find((s) => s.id === planSpotId);
    const attached = planComposerOpen
      ? {
          title:
            planTitle.trim() ||
            `${activeMeta.shortLabel} Meetup at ${spot?.title ?? activeGroup.areaName}`,
          spotId: spot?.id,
          placeTitle: spot ? `${spot.title} (${spot.areaName})` : activeGroup.areaName,
          meetTimeLabel: planTime.trim() || 'This Weekend · 6:30 AM',
          goingCount: 1,
          userJoined: true,
        }
      : undefined;

    onSendMessage(
      activeGroup.id,
      cleanText || 'Dropped a meetup plan for the group — tap Join Plan below!',
      attached,
    );

    setDraftText('');
    setPlanTitle('');
    setPlanComposerOpen(false);
  };

  const handleQuickPlanPreset = (
    preset: (typeof QUICK_PLAN_PRESETS)[number],
  ) => {
    const matched =
      spots.find((s) => s.id === preset.spotId) ??
      spots.find((s) =>
        s.title.toLowerCase().includes(preset.title.split(' ')[0].toLowerCase()),
      ) ??
      spots[0];

    onSendMessage(activeGroup.id, preset.chatIntro, {
      title: preset.title,
      spotId: matched?.id,
      placeTitle: matched
        ? `${matched.title} (${matched.areaName})`
        : preset.fallbackPlace,
      meetTimeLabel: preset.meetTimeLabel,
      goingCount: 1,
      userJoined: true,
    });
  };

  return (
    <div className="grid gap-3 @2xl:grid-cols-12">
      {/* Mobile / Narrow Horizontal Club Switcher */}
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 @2xl:hidden">
        {groups.map((grp) => {
          const meta = COMMUNITY_TYPE_META[grp.type];
          const Icon = meta.Icon;
          const active = grp.id === activeGroup.id;
          return (
            <Button
              key={grp.id}
              type="button"
              size="xs"
              variant={active ? 'default' : 'outline'}
              onClick={() => onSelectGroup(grp.id)}
              className="h-8 shrink-0 gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold"
              style={
                active
                  ? {
                      backgroundColor: grp.accentHex,
                      borderColor: grp.accentHex,
                      color: '#FFFFFF',
                    }
                  : undefined
              }
            >
              <Icon className="h-3 w-3" />
              <span>{meta.shortLabel}</span>
            </Button>
          );
        })}
      </div>

      {/* Desktop Left Channel Rail */}
      <Card className="hidden gap-0 overflow-hidden rounded-xl py-0 shadow-xs @2xl:col-span-4 @2xl:flex @2xl:h-[520px] @2xl:flex-col">
        <div className="border-b border-border bg-muted/40 px-3.5 py-2.5">
          <p className="text-xs font-semibold text-foreground">
            Community Channels
          </p>
          <p className="text-[11px] text-muted-foreground">
            Switch between your Nagpur groups
          </p>
        </div>
        <ScrollArea className="flex-1">
          <div className="divide-y divide-border">
            {groups.map((grp) => {
              const meta = COMMUNITY_TYPE_META[grp.type];
              const Icon = meta.Icon;
              const active = grp.id === activeGroup.id;
              const joined = joinedClubIds.includes(grp.id);
              const msgs = messages.filter((m) => m.groupId === grp.id);
              const latest = msgs
                .slice()
                .sort((a, b) => a.minutesAgo - b.minutesAgo)[0];

              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => onSelectGroup(grp.id)}
                  className={`flex w-full items-start gap-2.5 border-l-4 px-3 py-3 text-left transition ${
                    active ? 'bg-muted/65' : 'border-l-transparent hover:bg-muted/35'
                  }`}
                  style={
                    active ? { borderLeftColor: grp.accentHex } : undefined
                  }
                >
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: grp.accentHex }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {grp.name}
                      </p>
                      {joined && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#0F7A6C]" />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                      {latest
                        ? `${latest.senderName.split(' ')[0]}: ${latest.text}`
                        : grp.tagline}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </Card>

      {/* Active Group Chat Thread */}
      <Card className="flex h-[500px] flex-col gap-0 overflow-hidden rounded-xl py-0 shadow-xs @2xl:col-span-8 @2xl:h-[520px]">
        {/* Chat Thread Header */}
        <div
          className="h-1 w-full"
          style={{ backgroundColor: activeGroup.accentHex }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3.5 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white"
              style={{ backgroundColor: activeGroup.accentHex }}
            >
              <ActiveIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {activeGroup.name}
              </p>
              <p className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <Users className="h-3 w-3 text-[#EE5A24]" />
                <span>
                  {(
                    activeGroup.memberCount + (isJoined ? 1 : 0)
                  ).toLocaleString()}{' '}
                  members · {activeGroup.areaName}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="xs"
              variant={planComposerOpen ? 'default' : 'outline'}
              onClick={() => setPlanComposerOpen((v) => !v)}
              className="h-7 rounded-md px-2 text-[11px] font-semibold"
            >
              <CalendarPlus className="h-3 w-3" />
              <span>Plan</span>
            </Button>
            <Button
              type="button"
              size="xs"
              variant={isJoined ? 'outline' : 'default'}
              onClick={() => onToggleJoin(activeGroup.id)}
              className={`h-7 rounded-md px-2.5 text-[11px] font-semibold ${
                isJoined
                  ? 'border-[#0F7A6C]/35 bg-[#0F7A6C]/10 text-[#0B6156]'
                  : 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
              }`}
            >
              {isJoined ? 'Joined' : 'Join'}
            </Button>
          </div>
        </div>

        {/* Messages Feed */}
        <ScrollArea className="flex-1 bg-muted/25">
          <div className="space-y-3 p-3.5">
            {threadMessages.map((msg) => {
              const isMe = Boolean(msg.isMe);
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <Avatar size="sm" className="mt-0.5 shrink-0">
                    <AvatarFallback
                      className="text-[10px] font-bold text-white"
                      style={{
                        backgroundColor: isMe
                          ? '#261E54'
                          : activeGroup.accentHex,
                      }}
                    >
                      {msg.senderInitials}
                    </AvatarFallback>
                  </Avatar>

                  <div
                    className={`flex max-w-[85%] flex-col gap-1 ${
                      isMe ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {msg.senderName}
                      </span>
                      {msg.senderRole && (
                        <Badge
                          variant="secondary"
                          className="h-4 rounded-sm px-1 text-[9px] font-medium text-[#2E2A5B]"
                        >
                          {msg.senderRole}
                        </Badge>
                      )}
                      <span>{formatFreshness(msg.minutesAgo)}</span>
                    </div>

                    <div
                      className={`rounded-xl px-3 py-2 text-xs leading-relaxed shadow-2xs ${
                        isMe
                          ? 'bg-[#2E2A5B] text-white'
                          : 'border border-border bg-card text-foreground'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* Strava-style Interactive Attached Meetup Card inside Chat */}
                    {msg.attachedPlan && (
                      <div
                        className="mt-0.5 w-full min-w-[230px] max-w-[310px] rounded-xl border border-border border-l-4 bg-card p-3 shadow-xs"
                        style={{ borderLeftColor: activeGroup.accentHex }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#D9561F]">
                            <Sparkles className="h-3 w-3" />
                            Group Meetup Plan
                          </span>
                          <span className="text-[10px] font-medium text-muted-foreground">
                            {msg.attachedPlan.meetTimeLabel}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-foreground">
                          {msg.attachedPlan.title}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0 text-[#0F7A6C]" />
                          <span className="truncate">
                            {msg.attachedPlan.placeTitle}
                          </span>
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            variant={
                              msg.attachedPlan.userJoined
                                ? 'outline'
                                : 'default'
                            }
                            onClick={() => onTogglePlanJoin(msg.id)}
                            className={`h-7 flex-1 rounded-md text-[11px] font-semibold ${
                              msg.attachedPlan.userJoined
                                ? 'border-[#0F7A6C]/35 bg-[#0F7A6C]/10 text-[#0B6156]'
                                : 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
                            }`}
                          >
                            {msg.attachedPlan.userJoined && (
                              <Check className="h-3 w-3" />
                            )}
                            <span>
                              {msg.attachedPlan.userJoined
                                ? `Going (${msg.attachedPlan.goingCount})`
                                : `Join Plan (${msg.attachedPlan.goingCount})`}
                            </span>
                          </Button>
                          {msg.attachedPlan.spotId && (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                onViewOnMap(msg.attachedPlan!.spotId!)
                              }
                              className="h-7 rounded-md px-2 text-[11px] font-medium"
                            >
                              Map
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        {/* Quick Plan Attachment Tray */}
        {planComposerOpen && (
          <div className="border-t border-border bg-[#FFF7F3] p-3">
            <div className="flex items-center justify-between gap-2 pb-2">
              <span className="text-[11px] font-semibold text-[#B24112]">
                Attach Meetup Plan Card to Chat
              </span>
              <button
                type="button"
                onClick={() => setPlanComposerOpen(false)}
                aria-label="Close plan attachment"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">
                  Meetup Title
                </Label>
                <Input
                  type="text"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                  placeholder="e.g., 10K Recovery Run"
                  className="h-8 rounded-md bg-white text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">
                  Nagpur Location
                </Label>
                <Select
                  value={planSpotId}
                  onValueChange={(val) => val && setPlanSpotId(val)}
                >
                  <SelectTrigger className="h-8 w-full rounded-md bg-white text-xs">
                    <SelectValue>
                      {spots.find((s) => s.id === planSpotId)?.title ??
                        'Pick Nagpur Spot'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {spots.map((spot) => (
                      <SelectItem
                        key={spot.id}
                        value={spot.id}
                        className="text-xs"
                      >
                        {spot.title} ({spot.areaName})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[10px] text-muted-foreground">
                  Day &amp; Time
                </Label>
                <Input
                  type="text"
                  value={planTime}
                  onChange={(e) => setPlanTime(e.target.value)}
                  className="h-8 rounded-md bg-white text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* 1-Tap Plan Presets + Quick Reply Pills + Composer */}
        <div className="border-t border-border bg-card p-2.5">
          <div className="no-scrollbar mb-1.5 flex items-center gap-1.5 overflow-x-auto">
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-[#D9561F]">
              <Zap className="h-3 w-3" />
              1-Tap Plan:
            </span>
            {QUICK_PLAN_PRESETS.map((preset) => (
              <button
                key={preset.chipLabel}
                type="button"
                onClick={() => handleQuickPlanPreset(preset)}
                className="shrink-0 rounded-full border border-[#D9561F]/30 bg-[#FFF5F0] px-2.5 py-0.5 text-[10px] font-semibold text-[#B24112] transition hover:bg-[#D9561F] hover:text-white"
              >
                {preset.chipLabel}
              </button>
            ))}
          </div>

          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {QUICK_REPLIES.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => setDraftText(reply)}
                className="shrink-0 rounded-md border border-border bg-muted/45 px-2 py-1 text-[10px] font-medium text-muted-foreground transition hover:border-[#EE5A24]/40 hover:text-foreground"
              >
                {reply}
              </button>
            ))}
          </div>

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <Input
              type="text"
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              placeholder={`Message ${activeGroup.name}…`}
              className="h-9 flex-1 rounded-lg text-xs"
            />
            <Button
              type="submit"
              size="sm"
              className="h-9 rounded-lg bg-[#EE5A24] px-3.5 text-xs font-semibold text-white hover:bg-[#d84d1b]"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
