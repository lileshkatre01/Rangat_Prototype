import { useState, type FormEvent } from 'react';
import {
  Activity,
  Calendar,
  Check,
  MapPin,
  MessageSquare,
  Plus,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import type {
  CommunityChatMessage,
  CommunityGroup,
  CommunityType,
} from '../types/rangat';
import { buildMomentBackdropSvg } from '../utils/imageStrip';
import { ALL_COMMUNITY_TYPES, COMMUNITY_TYPE_META } from './CommunityMeta';
import { SmartImage } from './SmartImage';

interface CommunityClubsPanelProps {
  groups: CommunityGroup[];
  joinedClubIds: string[];
  messages: CommunityChatMessage[];
  onToggleJoin: (groupId: string) => void;
  onOpenChat: (groupId: string) => void;
  onCreateClub: (group: CommunityGroup) => void;
  onViewOnMap: (spotId: string) => void;
}

export function CommunityClubsPanel({
  groups,
  joinedClubIds,
  messages,
  onToggleJoin,
  onOpenChat,
  onCreateClub,
  onViewOnMap,
}: CommunityClubsPanelProps) {
  const [filterType, setFilterType] = useState<CommunityType | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<CommunityType>('running');
  const [newArea, setNewArea] = useState('Sitabuldi · Zero Mile');
  const [newTagline, setNewTagline] = useState('');
  const [newMeetup, setNewMeetup] = useState('Sunday · 6:00 AM Meetup');

  const visibleGroups =
    filterType === 'all' ? groups : groups.filter((g) => g.type === filterType);

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const meta = COMMUNITY_TYPE_META[newType];
    const cleanName = newName.trim() || `Nagpur ${meta.shortLabel} Club`;
    const cleanArea = newArea.trim() || 'Nagpur City';

    const created: CommunityGroup = {
      id: `club-custom-${Date.now()}`,
      name: cleanName,
      tagline:
        newTagline.trim() ||
        `Open Nagpur ${meta.shortLabel.toLowerCase()} group to chat, connect & organize local meetups.`,
      type: newType,
      areaName: cleanArea,
      coordinates: [79.0882, 21.1458],
      coverImageUrl: buildMomentBackdropSvg(
        cleanName,
        cleanArea,
        meta.colorHex,
        '#261E54',
        meta.shortLabel.toUpperCase(),
      ),
      fallbackImageUrl: buildMomentBackdropSvg(
        cleanName,
        cleanArea,
        meta.colorHex,
        '#261E54',
        meta.shortLabel.toUpperCase(),
      ),
      accentHex: meta.colorHex,
      memberCount: 1,
      weeklyActiveLabel: 'New community · Open to join',
      challengeTitle: `${meta.shortLabel} Kickoff Week`,
      challengeTargetLabel: '1 / 10 founders joined',
      challengeProgressPct: 20,
      nextEventTitle: newMeetup.trim() || 'First Group Meetup & Intro',
      nextEventTime: 'This Weekend · 6:30 AM',
      nextEventSpotId: 'ngp-futala-chaupati',
      nextEventMeetPoint: cleanArea,
      isSampleData: true,
    };

    onCreateClub(created);
    setNewName('');
    setNewTagline('');
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Strava-style Filter Strip + Create Community CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto pb-0.5">
          <Button
            type="button"
            size="xs"
            variant={filterType === 'all' ? 'default' : 'outline'}
            onClick={() => setFilterType('all')}
            className={`h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold ${
              filterType === 'all'
                ? 'bg-[#261E54] text-white hover:bg-[#1e1745]'
                : ''
            }`}
          >
            All Clubs ({groups.length})
          </Button>
          {ALL_COMMUNITY_TYPES.map((type) => {
            const meta = COMMUNITY_TYPE_META[type];
            const { Icon } = meta;
            const active = filterType === type;
            return (
              <Button
                key={type}
                type="button"
                size="xs"
                variant={active ? 'default' : 'outline'}
                onClick={() => setFilterType(type)}
                className="h-7 shrink-0 gap-1.5 rounded-lg px-2.5 text-[11px] font-semibold"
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
                <span>{meta.shortLabel}</span>
              </Button>
            );
          })}
        </div>

        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => setCreateOpen((v) => !v)}
          className="h-7 shrink-0 rounded-lg px-3 text-[11px] font-semibold"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>{createOpen ? 'Close' : 'Start a Club'}</span>
        </Button>
      </div>

      {/* Create Community Club Drawer Card */}
      {createOpen && (
        <Card className="rounded-xl border-[#EE5A24]/30 py-0 shadow-sm">
          <CardContent className="p-4">
            <form
              onSubmit={handleCreateSubmit}
              className="grid gap-3 @xl:grid-cols-2"
            >
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-foreground">
                  Create a Nagpur Community Club
                </h3>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">
                    Community Name *
                  </Label>
                  <Input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Wardha Road 10K Marathon Crew"
                    className="h-9 rounded-lg text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-muted-foreground">
                      Interest Type
                    </Label>
                    <Select
                      value={newType}
                      onValueChange={(val) =>
                        val && setNewType(val as CommunityType)
                      }
                    >
                      <SelectTrigger className="h-9 w-full rounded-lg text-xs font-medium">
                        <SelectValue>
                          {COMMUNITY_TYPE_META[newType].label}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {ALL_COMMUNITY_TYPES.map((type) => (
                          <SelectItem
                            key={type}
                            value={type}
                            className="text-xs"
                          >
                            {COMMUNITY_TYPE_META[type].label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px] font-medium text-muted-foreground">
                      Base Area
                    </Label>
                    <Input
                      type="text"
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value)}
                      className="h-9 rounded-lg text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col space-y-2.5">
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">
                    About &amp; First Plan
                  </Label>
                  <Textarea
                    rows={2}
                    value={newTagline}
                    onChange={(e) => setNewTagline(e.target.value)}
                    placeholder="Who should join and what activities you plan together…"
                    className="rounded-lg text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] font-medium text-muted-foreground">
                    First Scheduled Event
                  </Label>
                  <Input
                    type="text"
                    value={newMeetup}
                    onChange={(e) => setNewMeetup(e.target.value)}
                    className="h-9 rounded-lg text-xs"
                  />
                </div>
                <Button
                  type="submit"
                  className="mt-auto h-9 w-full rounded-lg bg-[#EE5A24] text-xs font-semibold text-white hover:bg-[#d84d1b]"
                >
                  Launch Club &amp; Open Group Chat
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Strava-Style Clubs Grid (responsive @container) */}
      <div className="grid gap-3.5 @lg:grid-cols-2 @3xl:grid-cols-3">
        {visibleGroups.map((group) => {
          const meta = COMMUNITY_TYPE_META[group.type];
          const { Icon } = meta;
          const isJoined = joinedClubIds.includes(group.id);
          const groupMsgsCount = messages.filter(
            (m) => m.groupId === group.id,
          ).length;
          const effectiveMembers = group.memberCount + (isJoined ? 1 : 0);

          return (
            <Card
              key={group.id}
              className={`flex flex-col gap-0 overflow-hidden rounded-xl border py-0 shadow-xs transition hover:shadow-md ${
                isJoined ? 'border-[#261E54]/25' : 'border-border'
              }`}
            >
              {/* Colored Accent Top Rule */}
              <div
                className="h-1 w-full"
                style={{ backgroundColor: group.accentHex }}
              />

              {/* Cover Header */}
              <div className="relative h-28 w-full">
                <SmartImage
                  src={group.coverImageUrl}
                  fallbackSrc={group.fallbackImageUrl}
                  alt={group.name}
                  className="h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#191536]/90 via-[#191536]/35 to-black/15" />

                <Badge
                  className="absolute left-2.5 top-2.5 gap-1 rounded-md border-0 text-[10px] font-semibold text-white shadow-xs"
                  style={{ backgroundColor: group.accentHex }}
                >
                  <Icon className="h-3 w-3" />
                  {meta.shortLabel}
                </Badge>

                <Badge
                  variant="secondary"
                  className="absolute right-2.5 top-2.5 rounded-md bg-white/95 text-[10px] font-semibold text-[#2E2A5B]"
                >
                  <Users className="h-3 w-3 text-[#EE5A24]" />
                  {effectiveMembers.toLocaleString()}
                </Badge>

                <div className="absolute inset-x-3 bottom-2.5 text-white">
                  <p className="truncate text-sm font-semibold tracking-tight">
                    {group.name}
                  </p>
                  <p className="flex items-center gap-1 truncate text-[11px] text-white/85">
                    <MapPin className="h-3 w-3 shrink-0 text-[#F7B731]" />
                    <span>{group.areaName}</span>
                  </p>
                </div>
              </div>

              <CardContent className="flex flex-1 flex-col gap-3 p-3.5">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {group.tagline}
                </p>

                {/* Strava Weekly Goal Progress */}
                <div className="rounded-lg border border-border/70 bg-muted/40 p-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="flex items-center gap-1 truncate font-semibold text-foreground">
                      <Activity
                        className="h-3 w-3 shrink-0"
                        style={{ color: group.accentHex }}
                      />
                      <span className="truncate">{group.challengeTitle}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[10px] font-semibold text-muted-foreground">
                      {group.challengeProgressPct}%
                    </span>
                  </div>
                  <Progress
                    value={group.challengeProgressPct}
                    className="mt-1.5 *:data-[slot=progress-track]:h-1.5"
                  />
                  <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>{group.challengeTargetLabel}</span>
                    <span className="font-medium text-[#0B6156]">
                      {group.weeklyActiveLabel}
                    </span>
                  </div>
                </div>

                {/* Next Group Event Box */}
                <div className="mt-auto flex items-start justify-between gap-2 rounded-lg border border-dashed border-border px-2.5 py-2 text-[11px]">
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 font-semibold text-foreground">
                      <Calendar className="h-3 w-3 shrink-0 text-[#D6246E]" />
                      <span className="truncate">{group.nextEventTitle}</span>
                    </p>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {group.nextEventTime} · {group.nextEventMeetPoint}
                    </p>
                  </div>
                  {group.nextEventSpotId && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => onViewOnMap(group.nextEventSpotId!)}
                      className="h-6 shrink-0 rounded-md px-1.5 text-[10px] font-semibold text-[#0F7A6C]"
                    >
                      Map
                    </Button>
                  )}
                </div>
              </CardContent>

              <CardFooter className="grid grid-cols-2 gap-2 border-t border-border bg-muted/25 p-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant={isJoined ? 'outline' : 'default'}
                  onClick={() => onToggleJoin(group.id)}
                  className={`h-8 rounded-lg text-[11px] font-semibold ${
                    isJoined
                      ? 'border-[#0F7A6C]/35 bg-[#0F7A6C]/10 text-[#0B6156] hover:bg-[#0F7A6C]/20'
                      : 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
                  }`}
                >
                  {isJoined ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Joined</span>
                    </>
                  ) : (
                    <span>Join Group</span>
                  )}
                </Button>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onOpenChat(group.id)}
                  className="h-8 rounded-lg text-[11px] font-semibold"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Chat ({groupMsgsCount})</span>
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
