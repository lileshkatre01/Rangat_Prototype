import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  MapPin,
  Monitor,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AddTab } from './components/AddTab';
import { BottomNav } from './components/BottomNav';
import { CATEGORY_META } from './components/CategoryMeta';
import { CommunityTab } from './components/CommunityTab';
import { FeedTab } from './components/FeedTab';
import { FestivalGuideView } from './components/FestivalGuideView';
import { MapFiltersBar } from './components/MapFiltersBar';
import { MapStoryRings } from './components/MapStoryRings';
import { MeTab } from './components/MeTab';
import { ModerationModal } from './components/ModerationModal';
import { NagpurMap } from './components/NagpurMap';
import { NearbyListDrawer } from './components/NearbyListDrawer';
import { PlaceDetailSheet } from './components/PlaceDetailSheet';
import { SmartImage } from './components/SmartImage';
import {
  COMMUNITY_INITIAL_MESSAGES,
  COMMUNITY_SAMPLE_BROADCASTS,
  COMMUNITY_SAMPLE_GROUPS,
  broadcastToDiscoveryItem,
} from './data/communitySeed';
import {
  NAGPUR_ANCHORS,
  NAGPUR_SAMPLE_ITEMS,
  NAGPUR_SAMPLE_MOMENTS,
  NAGPUR_SAMPLE_PLANS,
} from './data/nagpurSeed';
import {
  demoRepository,
  loadCheckedInIds,
  loadCheeredIds,
  loadClubMessages,
  loadCommunityBroadcasts,
  loadCustomClubs,
  loadCustomSpots,
  loadJoinedClubIds,
  loadMoments,
  loadPlans,
  loadSavedItemIds,
  persistCheckedInIds,
  persistCheeredIds,
  persistClubMessages,
  persistCommunityBroadcasts,
  persistCustomClubs,
  persistCustomSpots,
  persistJoinedClubIds,
  persistMoments,
  persistPlans,
  persistSavedItemIds,
  resetAllDemoStorage,
  type DiscoveryResult,
} from './data/repository';
import type {
  Category,
  CommunityBroadcast,
  CommunityChatMessage,
  CommunityGroup,
  DiscoveryItem,
  LngLat,
  ModerationCase,
  MomentItem,
  NavTab,
  PlanItem,
  PlanReplyStatus,
  RadiusKm,
  TimeLens,
} from './types/rangat';
import {
  formatDistance,
  formatFreshness,
  haversineDistanceMeters,
} from './utils/geo';

function useIsDesktopViewport(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true,
  );
  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isDesktop;
}

export function App() {
  const isDesktop = useIsDesktopViewport();
  const [mobilePreview, setMobilePreview] = useState(false);
  const useDesktopShell = isDesktop && !mobilePreview;

  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [festivalGuide, setFestivalGuide] = useState<{
    open: boolean;
    festivalId?: string;
  }>({ open: false });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [commandOpen, setCommandOpen] = useState(false);

  const [searchText, setSearchText] = useState('');
  const [timeLens, setTimeLens] = useState<TimeLens | 'all'>('all');
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [anchorId, setAnchorId] = useState<string>('sitabuldi');
  const [gpsCoords, setGpsCoords] = useState<LngLat | null>(null);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<RadiusKm>(5);
  const [customSpots, setCustomSpots] = useState<DiscoveryItem[]>(() =>
    loadCustomSpots(),
  );
  const [results, setResults] = useState<DiscoveryResult[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [listExpanded, setListExpanded] = useState(false);

  const [savedIds, setSavedIds] = useState<string[]>(() => loadSavedItemIds());
  const [checkedInIds, setCheckedInIds] = useState<string[]>(() =>
    loadCheckedInIds(),
  );
  const [moments, setMoments] = useState<MomentItem[]>(() => loadMoments());
  const [cheeredIds, setCheeredIds] = useState<string[]>(() =>
    loadCheeredIds(),
  );
  const [plans, setPlans] = useState<PlanItem[]>(() => loadPlans());
  const [communityBroadcasts, setCommunityBroadcasts] = useState<
    CommunityBroadcast[]
  >(() => loadCommunityBroadcasts());
  const [customClubs, setCustomClubs] = useState<CommunityGroup[]>(() =>
    loadCustomClubs(),
  );
  const [joinedClubIds, setJoinedClubIds] = useState<string[]>(() =>
    loadJoinedClubIds(),
  );
  const [clubMessages, setClubMessages] = useState<CommunityChatMessage[]>(() =>
    loadClubMessages(),
  );
  const [preselectedPlanSpotId, setPreselectedPlanSpotId] = useState<
    string | null
  >(null);

  const [moderationModalOpen, setModerationModalOpen] = useState(false);
  const [reportTargetMoment, setReportTargetMoment] =
    useState<MomentItem | null>(null);
  const [moderationCases, setModerationCases] = useState<ModerationCase[]>([
    {
      id: 'case-seed-1',
      momentId: 'mom-demo-audit',
      placeTitle: 'Sitabuldi Market Lane',
      caption: 'Logged removal record for IT Rules audit.',
      reason: 'spam_fake',
      slaLabel: 'Resolved in 18m',
      status: 'removed',
      reportedAtLabel: 'Today · 5:10 PM',
      auditNote: 'Removed by Moderator · Ref #NGP-042',
    },
  ]);

  const [flyToTarget, setFlyToTarget] = useState<{
    coordinates: LngLat;
    zoom?: number;
    nonce: number;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const allCommunityGroups = useMemo(
    () => [...customClubs, ...COMMUNITY_SAMPLE_GROUPS],
    [customClubs],
  );

  const communitySpots = useMemo(
    () => communityBroadcasts.map(broadcastToDiscoveryItem),
    [communityBroadcasts],
  );

  const combinedCustomSpots = useMemo(
    () => [...customSpots, ...communitySpots],
    [customSpots, communitySpots],
  );

  const allSpots = useMemo(
    () => [...combinedCustomSpots, ...NAGPUR_SAMPLE_ITEMS],
    [combinedCustomSpots],
  );

  const activeAnchor = useMemo(() => {
    if (anchorId === 'gps' && gpsCoords) {
      return {
        id: 'gps',
        label: 'My Location',
        subtitle: 'Browser GPS',
        coordinates: gpsCoords,
      };
    }
    return NAGPUR_ANCHORS.find((a) => a.id === anchorId) ?? NAGPUR_ANCHORS[0];
  }, [anchorId, gpsCoords]);

  const communityAlertsInRadius = useMemo(
    () =>
      communityBroadcasts.filter(
        (b) =>
          haversineDistanceMeters(activeAnchor.coordinates, b.coordinates) <=
          b.notifyRadiusM,
      ).length,
    [communityBroadcasts, activeAnchor],
  );

  useEffect(() => {
    let cancelled = false;
    void demoRepository
      .queryDiscovery(
        {
          searchText,
          categories: selectedCategories,
          timeLens,
          radiusKm,
          anchor: activeAnchor.coordinates,
        },
        combinedCustomSpots,
      )
      .then((nextResults) => {
        if (cancelled) return;
        setResults(nextResults);
        if (
          selectedId &&
          !nextResults.some((entry) => entry.item.id === selectedId)
        ) {
          setSelectedId(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    searchText,
    selectedCategories,
    timeLens,
    radiusKm,
    activeAnchor,
    selectedId,
    combinedCustomSpots,
  ]);

  const selectedResult = useMemo(
    () => results.find((entry) => entry.item.id === selectedId) ?? null,
    [results, selectedId],
  );

  const selectedSpotMoments = useMemo(() => {
    if (!selectedResult) return [];
    return moments.filter(
      (m) =>
        m.placeId === selectedResult.item.id &&
        m.moderationStatus !== 'hidden',
    );
  }, [moments, selectedResult]);

  const handleToggleCategory = (category: Category) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category],
    );
  };

  const handleSelectAnchor = (nextId: string) => {
    setAnchorId(nextId);
    setGpsStatus(null);
    const anchor = NAGPUR_ANCHORS.find((a) => a.id === nextId);
    if (anchor) {
      setFlyToTarget({
        coordinates: anchor.coordinates,
        zoom: radiusKm === 2 ? 13.4 : radiusKm === 5 ? 12.6 : 11.8,
        nonce: Date.now(),
      });
    }
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('GPS unavailable here; staying on Sitabuldi.');
      return;
    }
    setGpsStatus('Locating…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: LngLat = [pos.coords.longitude, pos.coords.latitude];
        const insideNagpur =
          coords[0] >= 78.75 &&
          coords[0] <= 79.45 &&
          coords[1] >= 20.85 &&
          coords[1] <= 21.48;
        if (!insideNagpur) {
          setAnchorId('sitabuldi');
          setGpsStatus('Outside Nagpur bounds; anchored at Sitabuldi.');
          return;
        }
        setGpsCoords(coords);
        setAnchorId('gps');
        setGpsStatus('Centered on your Nagpur GPS.');
        setFlyToTarget({ coordinates: coords, zoom: 13.4, nonce: Date.now() });
      },
      () => {
        setGpsStatus('Location access skipped; anchored at Sitabuldi.');
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  const handleSelectItem = (id: string) => {
    setSelectedId(id);
    setSidebarOpen(false);
    setListExpanded(false);
    const match = results.find((entry) => entry.item.id === id);
    if (match) {
      setFlyToTarget({
        coordinates: match.item.coordinates,
        zoom: 14.1,
        nonce: Date.now(),
      });
    }
  };

  const handleJumpToPlaceById = (placeId: string) => {
    const found = allSpots.find((s) => s.id === placeId);
    if (!found) return;
    setFestivalGuide({ open: false });
    setActiveTab('map');
    setSidebarOpen(false);
    setSearchText('');
    setSelectedCategories([]);
    setTimeLens('all');
    setRadiusKm(null);
    setListExpanded(false);
    setSelectedId(found.id);
    setFlyToTarget({
      coordinates: found.coordinates,
      zoom: 14.3,
      nonce: Date.now(),
    });
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((saved) => saved !== id)
        : [...prev, id];
      persistSavedItemIds(next);
      return next;
    });
  };

  const handleCheckInSpot = (id: string) => {
    if (checkedInIds.includes(id)) {
      toast.info('Already checked in here — stamp updated in Passport.');
      return;
    }
    const next = [...checkedInIds, id];
    setCheckedInIds(next);
    persistCheckedInIds(next);
    toast.success('Checked in! Passport updated (1h friend delay active).');
  };

  const handleToggleCheer = (momentId: string) => {
    const alreadyCheered = cheeredIds.includes(momentId);
    const nextCheered = alreadyCheered
      ? cheeredIds.filter((id) => id !== momentId)
      : [...cheeredIds, momentId];
    setCheeredIds(nextCheered);
    persistCheeredIds(nextCheered);

    setMoments((prev) => {
      const next = prev.map((m) =>
        m.id === momentId
          ? {
              ...m,
              cheersCount: Math.max(
                0,
                m.cheersCount + (alreadyCheered ? -1 : 1),
              ),
            }
          : m,
      );
      persistMoments(next);
      return next;
    });
  };

  const handlePublishMoment = (moment: MomentItem) => {
    setMoments((prev) => {
      const next = [moment, ...prev];
      persistMoments(next);
      return next;
    });
    setActiveTab('feed');
    toast.success('Moment shared to the 24h Nagpur feed!');
  };

  const handlePublishSpot = (spot: DiscoveryItem) => {
    setCustomSpots((prev) => {
      const next = [spot, ...prev];
      persistCustomSpots(next);
      return next;
    });
    setFestivalGuide({ open: false });
    setActiveTab('map');
    setSidebarOpen(true);
    setSearchText('');
    setSelectedCategories([]);
    setTimeLens('all');
    setRadiusKm(null);
    setSelectedId(spot.id);
    setFlyToTarget({
      coordinates: spot.coordinates,
      zoom: 14.3,
      nonce: Date.now(),
    });
    toast.success(`"${spot.title}" is now live on the Nagpur map!`);
  };

  const handleCreatePlan = (plan: PlanItem) => {
    setPlans((prev) => {
      const next = [plan, ...prev];
      persistPlans(next);
      return next;
    });
    toast.success('Plan created — ready to share on WhatsApp!');
  };

  const handleUpdateMyReply = (
    planId: string,
    status: PlanReplyStatus,
    noteChip: string,
  ) => {
    setPlans((prev) => {
      const next = prev.map((plan) => {
        if (plan.id !== planId) return plan;
        const hasMe = plan.replies.some((r) => r.userName.includes('(You)'));
        const updatedReplies = hasMe
          ? plan.replies.map((r) =>
              r.userName.includes('(You)') ? { ...r, status, noteChip } : r,
            )
          : [
              ...plan.replies,
              {
                id: `rep-${Date.now()}`,
                userName: 'Aarav (You)',
                status,
                noteChip,
              },
            ];
        return { ...plan, replies: updatedReplies };
      });
      persistPlans(next);
      return next;
    });
  };

  const handleSubmitReport = (
    moment: MomentItem,
    reason: ModerationCase['reason'],
  ) => {
    const sla =
      reason === 'nudity_impersonation'
        ? '2h IT Rules SLA'
        : reason === 'govt_court_order'
          ? '3h IT Rules SLA'
          : 'Review Queue';

    setMoments((prev) => {
      const next = prev.map((m) =>
        m.id === moment.id ? { ...m, moderationStatus: 'hidden' as const } : m,
      );
      persistMoments(next);
      return next;
    });

    setModerationCases((prev) => [
      {
        id: `case-${Date.now()}`,
        momentId: moment.id,
        placeTitle: moment.placeTitle,
        caption: moment.caption,
        reason,
        slaLabel: sla,
        status: 'hidden_review',
        reportedAtLabel: 'Just now',
        auditNote: `Auto-hidden pending review (${sla})`,
      },
      ...prev,
    ]);
    toast.warning('Hidden from feed & logged for moderator review.');
  };

  const handleResolveModerationCase = (
    caseId: string,
    momentId: string,
    decision: 'approved' | 'removed',
  ) => {
    setModerationCases((prev) =>
      prev.map((c) =>
        c.id === caseId
          ? {
              ...c,
              status: decision,
              auditNote:
                decision === 'approved'
                  ? 'Restored to Feed by Moderator'
                  : 'Removed permanently · IT Rules log saved',
            }
          : c,
      ),
    );
    setMoments((prev) => {
      const next = prev.map((m) =>
        m.id === momentId
          ? {
              ...m,
              moderationStatus:
                decision === 'approved'
                  ? ('approved' as const)
                  : ('hidden' as const),
            }
          : m,
      );
      persistMoments(next);
      return next;
    });
  };

  const handlePublishBroadcast = (broadcast: CommunityBroadcast) => {
    setCommunityBroadcasts((prev) => {
      const next = [broadcast, ...prev];
      persistCommunityBroadcasts(next);
      return next;
    });
    const dist = haversineDistanceMeters(
      activeAnchor.coordinates,
      broadcast.coordinates,
    );
    const radiusLabel =
      broadcast.notifyRadiusM >= 1000
        ? `${broadcast.notifyRadiusM / 1000} km`
        : `${broadcast.notifyRadiusM} m`;
    if (dist <= broadcast.notifyRadiusM) {
      toast.success(
        `Notification triggered! "${broadcast.title}" is within ${radiusLabel} of ${activeAnchor.label}.`,
      );
    } else {
      toast.info(
        `Mahaprasad card posted — alerting users within ${radiusLabel} of ${broadcast.areaName}.`,
      );
    }
  };

  const handleToggleJoinClub = (groupId: string) => {
    setJoinedClubIds((prev) => {
      const joining = !prev.includes(groupId);
      const next = joining
        ? [...prev, groupId]
        : prev.filter((id) => id !== groupId);
      persistJoinedClubIds(next);
      const grp = allCommunityGroups.find((g) => g.id === groupId);
      if (grp) {
        toast.success(
          joining
            ? `Joined ${grp.name}! Jump into Group Chat anytime.`
            : `Left ${grp.name}.`,
        );
      }
      return next;
    });
  };

  const handleCreateClub = (group: CommunityGroup) => {
    setCustomClubs((prev) => {
      const next = [group, ...prev];
      persistCustomClubs(next);
      return next;
    });
    setJoinedClubIds((prev) => {
      const next = prev.includes(group.id) ? prev : [group.id, ...prev];
      persistJoinedClubIds(next);
      return next;
    });
    toast.success(`Launched "${group.name}" & opened your club chat!`);
  };

  const handleSendClubMessage = (
    groupId: string,
    text: string,
    attachedPlan?: CommunityChatMessage['attachedPlan'],
  ) => {
    const newMsg: CommunityChatMessage = {
      id: `msg-${Date.now()}`,
      groupId,
      senderName: 'Aarav Kulkarni (You)',
      senderInitials: 'AK',
      senderRole: 'Member',
      text,
      minutesAgo: 0,
      isMe: true,
      attachedPlan,
    };
    setClubMessages((prev) => {
      const next = [newMsg, ...prev];
      persistClubMessages(next);
      return next;
    });
    if (attachedPlan) {
      toast.success(`Meetup plan "${attachedPlan.title}" shared to chat!`);
    }
  };

  const handleToggleChatPlanJoin = (messageId: string) => {
    setClubMessages((prev) => {
      const next = prev.map((m) => {
        if (m.id !== messageId || !m.attachedPlan) return m;
        const joining = !m.attachedPlan.userJoined;
        return {
          ...m,
          attachedPlan: {
            ...m.attachedPlan,
            userJoined: joining,
            goingCount: Math.max(
              1,
              m.attachedPlan.goingCount + (joining ? 1 : -1),
            ),
          },
        };
      });
      persistClubMessages(next);
      return next;
    });
  };

  const handleResetDemo = () => {
    resetAllDemoStorage();
    setCustomSpots([]);
    setCommunityBroadcasts(COMMUNITY_SAMPLE_BROADCASTS);
    setCustomClubs([]);
    setJoinedClubIds(['club-marathon', 'club-mahaprasad', 'club-running']);
    setClubMessages(COMMUNITY_INITIAL_MESSAGES);
    setMoments(NAGPUR_SAMPLE_MOMENTS);
    setPlans(NAGPUR_SAMPLE_PLANS);
    setSavedIds(['ngp-futala-chaupati', 'ngp-shobha-yatra']);
    setCheckedInIds(['ngp-kp-tarri-poha', 'ngp-vnit-open-mic']);
    setCheeredIds(['mom-futala-sunset']);
    toast.info('Preview data reset.');
  };

  const commandPalette = (
    <CommandDialog
      open={commandOpen}
      onOpenChange={setCommandOpen}
      title="Search Nagpur"
      description="Jump to any spot, Nagpur club, Mahaprasad Bhandara, or Festival route"
    >
      <Command className="rounded-xl">
        <CommandInput placeholder="Search Futala, Marathon club, Mahaprasad, Swimming, VNIT…" />
        <CommandList>
          <CommandEmpty>No Nagpur places or clubs found.</CommandEmpty>
          <CommandGroup heading="Nagpur Strava-Style Clubs">
            {allCommunityGroups.map((g) => (
              <CommandItem
                key={g.id}
                value={`${g.name} ${g.type} ${g.areaName}`}
                onSelect={() => {
                  setCommandOpen(false);
                  setFestivalGuide({ open: false });
                  setActiveTab('community');
                }}
              >
                <Flame
                  className="h-4 w-4 shrink-0"
                  style={{ color: g.accentHex }}
                />
                <span>{g.name}</span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {g.areaName}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Community & Mahaprasad">
            {communityBroadcasts.map((b) => (
              <CommandItem
                key={b.id}
                value={`${b.title} ${b.areaName} ${b.menuNote}`}
                onSelect={() => {
                  setCommandOpen(false);
                  handleJumpToPlaceById(b.spotId);
                }}
              >
                <MapPin className="h-4 w-4 text-[#EE5A24]" />
                <span>{b.title}</span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {b.areaName}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Nagpur Places & Events">
            {NAGPUR_SAMPLE_ITEMS.map((item) => (
              <CommandItem
                key={item.id}
                value={`${item.title} ${item.areaName} ${item.category}`}
                onSelect={() => {
                  setCommandOpen(false);
                  handleJumpToPlaceById(item.id);
                }}
              >
                <MapPin className="h-4 w-4 text-primary" />
                <span>{item.title}</span>
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {item.areaName}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );

  // =========================================================
  // DESKTOP FULL-BLEED INTERACTIVE WEB APP
  // =========================================================
  if (useDesktopShell) {
    const showExploreMap = activeTab === 'map' && !festivalGuide.open;

    return (
      <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
        {commandPalette}

        {/* Docked shadcn/ui Top App Bar */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/95 px-3 backdrop-blur-sm lg:px-4">
          {/* Left Brand + City Badge */}
          <div className="flex shrink-0 items-center gap-2.5 whitespace-nowrap">
            <img
              src="./rangat-logo.png"
              alt="Rangat"
              className="h-6 w-auto shrink-0 object-contain"
            />
            <Separator orientation="vertical" className="h-5 shrink-0" />
            <Badge
              variant="outline"
              className="rounded-md font-medium text-muted-foreground 2xl:hidden"
            >
              Nagpur
            </Badge>
            <Badge
              variant="outline"
              className="hidden rounded-md font-medium text-muted-foreground 2xl:inline-flex"
            >
              Nagpur · Sample Data
            </Badge>
          </div>

          {/* Center 4-Mode Navigation (Snap Map / Strava inspired low-tap bar) */}
          <Tabs
            value={
              festivalGuide.open || activeTab === 'me'
                ? ''
                : activeTab === 'plans'
                  ? 'community'
                  : activeTab
            }
            onValueChange={(val) => {
              if (!val) return;
              setFestivalGuide({ open: false });
              setActiveTab(val as NavTab);
            }}
            className="min-w-0 shrink-0"
          >
            <TabsList className="h-9 rounded-lg p-1">
              <TabsTrigger value="map" className="rounded-md px-3 text-xs font-medium xl:px-3.5">
                Explore
              </TabsTrigger>
              <TabsTrigger value="feed" className="rounded-md px-3 text-xs font-medium xl:px-3.5">
                Moments
              </TabsTrigger>
              <TabsTrigger
                value="add"
                className="gap-1 rounded-md px-3 text-xs font-semibold text-[#B24112] xl:px-3.5"
              >
                <Plus className="h-3.5 w-3.5 text-[#D9561F]" />
                <span>Post</span>
              </TabsTrigger>
              <TabsTrigger
                value="community"
                className="gap-1.5 rounded-md px-3 text-xs font-medium xl:px-3.5"
              >
                <span>Clubs &amp; Chat</span>
                {communityAlertsInRadius > 0 && (
                  <Badge className="h-4 min-w-4 rounded-sm bg-[#D9561F] px-1 text-[10px] font-semibold text-white">
                    {communityAlertsInRadius}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Right Command Search, Festival Live, Safety & Passport Avatar */}
          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              aria-label="Quick Search Nagpur (Ctrl+K)"
              className="h-8 shrink-0 justify-between gap-2 rounded-lg bg-muted/50 px-2.5 text-xs font-normal text-muted-foreground lg:w-44 xl:w-52"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden truncate lg:inline">Search Nagpur…</span>
              </span>
              <kbd className="pointer-events-none hidden shrink-0 items-center gap-0.5 rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-foreground md:inline-flex">
                <span>⌘</span>
                <span>K</span>
              </kbd>
            </Button>

            <Button
              type="button"
              size="sm"
              variant={festivalGuide.open ? 'default' : 'outline'}
              onClick={() =>
                setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
              }
              className={`h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium ${
                festivalGuide.open
                  ? 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
                  : 'border-[#D9561F]/30 text-[#B24112] hover:bg-[#FFF5F0]'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Festival Live</span>
            </Button>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="outline"
                    onClick={() => {
                      setReportTargetMoment(moments[0] ?? null);
                      setModerationModalOpen(true);
                    }}
                    aria-label="Moderation and Safety Queue"
                    className="h-8 w-8 rounded-lg"
                  />
                }
              >
                <ShieldCheck className="h-4 w-4 text-[#0F7A6C]" />
              </TooltipTrigger>
              <TooltipContent>Moderation &amp; IT Rules Queue</TooltipContent>
            </Tooltip>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setMobilePreview(true)}
              className="h-8 rounded-lg px-2.5 text-xs font-medium"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Mobile View</span>
              <span className="xl:hidden">Mobile</span>
            </Button>

            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    onClick={() => {
                      setFestivalGuide({ open: false });
                      setActiveTab('me');
                    }}
                    aria-label="Open Nagpur Passport and Saved Places"
                    className={`relative ml-0.5 flex h-8 w-8 items-center justify-center rounded-full transition focus:outline-none ${
                      activeTab === 'me' && !festivalGuide.open
                        ? 'ring-2 ring-[#D9561F] ring-offset-2'
                        : 'hover:ring-2 hover:ring-[#1D1856]/40'
                    }`}
                  />
                }
              >
                <Avatar size="sm" className="h-8 w-8 border border-border">
                  <AvatarFallback className="bg-[#1D1856] text-[11px] font-bold text-white">
                    AK
                  </AvatarFallback>
                </Avatar>
                {savedIds.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-white bg-[#D9561F] px-1 text-[9px] font-bold text-white">
                    {savedIds.length}
                  </span>
                )}
              </TooltipTrigger>
              <TooltipContent>Passport · Saved ({savedIds.length})</TooltipContent>
            </Tooltip>
          </div>
        </header>

        {/* Main Workspace Below Navbar */}
        <div className="relative flex flex-1 overflow-hidden">
          {showExploreMap ? (
            <>
              {sidebarOpen ? (
                <aside className="z-20 flex w-[385px] shrink-0 flex-col border-r border-border bg-background xl:w-[405px]">
                  <MapFiltersBar
                    embedded
                    allSpots={allSpots}
                    searchText={searchText}
                    onSearchChange={setSearchText}
                    onPickSpotFromSearch={handleJumpToPlaceById}
                    timeLens={timeLens}
                    onTimeLensChange={setTimeLens}
                    selectedCategories={selectedCategories}
                    onToggleCategory={handleToggleCategory}
                    onClearCategories={() => setSelectedCategories([])}
                    anchorId={anchorId}
                    onSelectAnchor={handleSelectAnchor}
                    onUseGps={handleUseGps}
                    gpsStatus={gpsStatus}
                    radiusKm={radiusKm}
                    onRadiusChange={setRadiusKm}
                    onOpenFestivalGuide={(festivalId) =>
                      setFestivalGuide({ open: true, festivalId })
                    }
                  />

                  <div className="flex items-center justify-between border-b border-border bg-muted/30 px-3.5 py-2 text-xs">
                    <span className="font-medium text-muted-foreground">
                      <strong className="font-semibold text-foreground">
                        {results.length}
                      </strong>{' '}
                      {results.length === 1 ? 'spot' : 'spots'} around{' '}
                      {activeAnchor.label}
                    </span>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => setSidebarOpen(false)}
                      className="h-6 rounded-md px-2 text-xs font-medium text-muted-foreground"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      <span>Hide</span>
                    </Button>
                  </div>

                  <ScrollArea className="flex-1 bg-muted/20">
                    <div className="space-y-2 p-2.5">
                      {results.length === 0 ? (
                        <Card className="rounded-xl p-6 text-center shadow-none">
                          <p className="text-xs font-medium text-muted-foreground">
                            No spots match these filters. Try widening the radius
                            or clearing a category.
                          </p>
                        </Card>
                      ) : (
                        results.map(({ item, distanceMeters }) => {
                          const meta = CATEGORY_META[item.category];
                          const { Icon } = meta;
                          const isHovered = hoveredId === item.id;
                          const isSelected = selectedId === item.id;
                          return (
                            <Card
                              key={item.id}
                              size="sm"
                              onClick={() => handleSelectItem(item.id)}
                              onMouseEnter={() => setHoveredId(item.id)}
                              onMouseLeave={() => setHoveredId(null)}
                              className={`cursor-pointer flex-row items-center gap-3 rounded-xl p-2.5 shadow-2xs transition ${
                                isSelected
                                  ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                                  : isHovered
                                    ? 'border-primary/40 bg-card shadow-xs'
                                    : 'bg-card hover:border-border/80 hover:shadow-xs'
                              }`}
                            >
                              <SmartImage
                                src={item.imageUrl}
                                fallbackSrc={item.fallbackImageUrl}
                                alt={item.title}
                                className="h-16 w-20 shrink-0 rounded-lg border border-border"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1.5">
                                  <Badge
                                    variant="secondary"
                                    className={`h-5 gap-1 rounded-md px-1.5 text-[10px] font-medium ${meta.textClass}`}
                                  >
                                    <Icon className="h-2.5 w-2.5" />
                                    {meta.label}
                                  </Badge>
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#0B6156]">
                                    <Clock className="h-2.5 w-2.5" />
                                    {formatFreshness(item.freshnessMinutesAgo)}
                                  </span>
                                </div>
                                <p className="mt-1 truncate text-xs font-semibold text-foreground">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                  <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                                  {item.areaName} ·{' '}
                                  {formatDistance(distanceMeters)}
                                </p>
                                <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                                  <span>
                                    {item.crowd} ·{' '}
                                    <strong className="font-medium text-foreground">
                                      {item.priceInr && item.priceInr > 0
                                        ? `~₹${item.priceInr}`
                                        : 'Free'}
                                    </strong>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleCheckInSpot(item.id);
                                    }}
                                    className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition ${
                                      checkedInIds.includes(item.id)
                                        ? 'border-[#0F7A6C]/40 bg-[#0F7A6C]/10 text-[#0B6156]'
                                        : 'border-border bg-white text-foreground hover:border-[#D9561F]/50 hover:text-[#D9561F]'
                                    }`}
                                  >
                                    {checkedInIds.includes(item.id) && (
                                      <Check className="h-2.5 w-2.5" />
                                    )}
                                    <span>
                                      {checkedInIds.includes(item.id)
                                        ? 'Checked'
                                        : 'Check In'}
                                    </span>
                                  </button>
                                </div>
                              </div>
                            </Card>
                          );
                        })
                      )}
                    </div>
                  </ScrollArea>
                </aside>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSidebarOpen(true)}
                  className="absolute left-3 top-3 z-20 h-9 gap-1.5 rounded-full border-border bg-white/95 px-3.5 text-xs font-semibold shadow-md backdrop-blur"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#D9561F]" />
                  <span>{results.length} Spots</span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              )}

              {/* Map Canvas + Floating 1-Tap Story Rings */}
              <div className="relative flex-1">
                <div
                  className={`pointer-events-none absolute top-3 z-10 flex transition-all ${
                    sidebarOpen ? 'left-3' : 'left-[136px]'
                  } ${selectedResult ? 'right-[406px]' : 'right-14'}`}
                >
                  <div className="max-w-full overflow-hidden">
                    <MapStoryRings
                      results={results}
                      selectedId={selectedId}
                      onSelectSpot={handleSelectItem}
                      onOpenFestivalLive={() =>
                        setFestivalGuide({
                          open: true,
                          festivalId: 'shobha-yatra',
                        })
                      }
                    />
                  </div>
                </div>

                <NagpurMap
                  results={results}
                  anchor={activeAnchor.coordinates}
                  anchorLabel={activeAnchor.label}
                  radiusKm={radiusKm}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  savedIds={savedIds}
                  checkedInIds={checkedInIds}
                  selectedAlertCircle={
                    selectedResult?.item.notifyRadiusM
                      ? {
                          coordinates: selectedResult.item.coordinates,
                          radiusM: selectedResult.item.notifyRadiusM,
                        }
                      : null
                  }
                  leftPaddingPx={24}
                  topPaddingPx={96}
                  bottomPaddingPx={24}
                  flyToTarget={flyToTarget}
                  onSelectItem={handleSelectItem}
                  onHoverItem={setHoveredId}
                />
              </div>

              {/* Place Details Slide-Over shadcn Sheet (non-modal so map stays clickable) */}
              <Sheet
                open={Boolean(selectedResult)}
                modal={false}
                onOpenChange={(open) => {
                  if (!open) setSelectedId(null);
                }}
              >
                <SheetContent
                  side="right"
                  showOverlay={false}
                  showCloseButton={false}
                  className="top-14 h-[calc(100vh-3.5rem)] w-[390px] border-l border-border p-0 shadow-2xl sm:max-w-[390px]"
                >
                  {selectedResult && (
                    <PlaceDetailSheet
                      layout="panel"
                      result={selectedResult}
                      spotMoments={selectedSpotMoments}
                      isSaved={savedIds.includes(selectedResult.item.id)}
                      isCheckedIn={checkedInIds.includes(selectedResult.item.id)}
                      onToggleSave={handleToggleSave}
                      onCheckIn={handleCheckInSpot}
                      onOpenPlans={(id) => {
                        setPreselectedPlanSpotId(id);
                        setActiveTab('community');
                      }}
                      onOpenFestivalGuide={(festivalId) =>
                        setFestivalGuide({ open: true, festivalId })
                      }
                      onOpenFeedSpot={() => setActiveTab('feed')}
                      onClose={() => setSelectedId(null)}
                    />
                  )}
                </SheetContent>
              </Sheet>
            </>
          ) : (
            <div className="flex flex-1 flex-col overflow-hidden bg-muted/30">
            {festivalGuide.open ? (
              <FestivalGuideView
                initialFestivalId={festivalGuide.festivalId}
                onBackToMap={() => {
                  setFestivalGuide({ open: false });
                  setActiveTab('map');
                }}
              />
            ) : activeTab === 'feed' ? (
              <FeedTab
                moments={moments}
                cheeredIds={cheeredIds}
                savedPlaceIds={savedIds}
                onToggleCheer={handleToggleCheer}
                onToggleSavePlace={handleToggleSave}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenAddMoment={() => setActiveTab('add')}
                onReportMoment={(momentId) => {
                  const target =
                    moments.find((m) => m.id === momentId) ?? null;
                  setReportTargetMoment(target);
                  setModerationModalOpen(true);
                }}
              />
            ) : activeTab === 'add' ? (
              <AddTab
                spots={allSpots}
                onPublishMoment={handlePublishMoment}
                onPublishSpot={handlePublishSpot}
              />
            ) : activeTab === 'community' || activeTab === 'plans' ? (
              <CommunityTab
                broadcasts={communityBroadcasts}
                groups={allCommunityGroups}
                joinedClubIds={joinedClubIds}
                clubMessages={clubMessages}
                spots={allSpots}
                plans={plans}
                preselectedPlanSpotId={preselectedPlanSpotId}
                onClearPreselectedSpot={() => setPreselectedPlanSpotId(null)}
                onCreatePlan={handleCreatePlan}
                onUpdateMyReply={handleUpdateMyReply}
                onOpenFestivalTeaser={() =>
                  setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
                }
                anchorId={anchorId}
                anchorCoordinates={activeAnchor.coordinates}
                anchorLabel={activeAnchor.label}
                onSelectAnchor={handleSelectAnchor}
                onPublishBroadcast={handlePublishBroadcast}
                onToggleJoinClub={handleToggleJoinClub}
                onCreateClub={handleCreateClub}
                onSendClubMessage={handleSendClubMessage}
                onToggleChatPlanJoin={handleToggleChatPlanJoin}
                onViewOnMap={handleJumpToPlaceById}
              />
            ) : (
              <MeTab
                spots={allSpots}
                savedIds={savedIds}
                checkedInIds={checkedInIds}
                moments={moments}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenModerationDemo={() => {
                  setReportTargetMoment(null);
                  setModerationModalOpen(true);
                }}
                onResetDemo={handleResetDemo}
              />
            )}
          </div>
        )}
        </div>

        <ModerationModal
          open={moderationModalOpen}
          targetMoment={reportTargetMoment}
          cases={moderationCases}
          onClose={() => setModerationModalOpen(false)}
          onSubmitReport={handleSubmitReport}
          onResolveCase={handleResolveModerationCase}
        />
      </div>
    );
  }

  // =========================================================
  // MOBILE NATIVE VIEW (OR TOGGLED MOBILE PREVIEW ON DESKTOP)
  // =========================================================
  return (
    <div className="flex h-full w-full items-center justify-center bg-muted md:p-4">
      {commandPalette}

      {isDesktop && (
        <Button
          type="button"
          variant="outline"
          onClick={() => setMobilePreview(false)}
          className="fixed right-5 top-5 z-50 rounded-lg border-border bg-card/95 px-3.5 text-xs font-semibold text-foreground shadow-md backdrop-blur"
        >
          <Monitor className="h-3.5 w-3.5 text-[#EE5A24]" />
          <span>Back to Full Map</span>
        </Button>
      )}

      <main className="relative flex h-full w-full flex-col overflow-hidden bg-card shadow-2xl md:h-[820px] md:max-h-[94vh] md:max-w-[420px] md:rounded-[34px] md:ring-8 md:ring-slate-900/10">
        {festivalGuide.open ? (
          <FestivalGuideView
            initialFestivalId={festivalGuide.festivalId}
            onBackToMap={() => setFestivalGuide({ open: false })}
          />
        ) : (
          <>
            {activeTab !== 'map' && (
              <header className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-background px-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="flex items-center gap-2 text-left focus:outline-none"
                >
                  <img
                    src="./rangat-icon.png"
                    alt="Rangat"
                    className="h-6 w-6 rounded-md border border-border object-cover"
                  />
                  <span className="text-xs font-semibold text-foreground">
                    {activeTab === 'feed'
                      ? 'Nagpur Moments'
                      : activeTab === 'add'
                        ? 'Quick Post'
                        : activeTab === 'me'
                          ? 'Nagpur Passport'
                          : 'Clubs & Chat'}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFestivalGuide({
                        open: true,
                        festivalId: 'shobha-yatra',
                      })
                    }
                    className="inline-flex h-7 items-center gap-1 rounded-full border border-[#D9561F]/30 bg-[#FFF5F0] px-2 text-[10px] font-semibold text-[#B24112]"
                  >
                    <Flame className="h-3 w-3 text-[#D9561F]" />
                    <span>Live</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('me')}
                    aria-label="Open Passport and Saved Places"
                    className={`relative rounded-full focus:outline-none ${
                      activeTab === 'me'
                        ? 'ring-2 ring-[#D9561F] ring-offset-1'
                        : ''
                    }`}
                  >
                    <Avatar size="sm" className="h-7 w-7 border border-border">
                      <AvatarFallback className="bg-[#1D1856] text-[10px] font-bold text-white">
                        AK
                      </AvatarFallback>
                    </Avatar>
                    {savedIds.length > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-white bg-[#D9561F] px-0.5 text-[8px] font-bold text-white">
                        {savedIds.length}
                      </span>
                    )}
                  </button>
                </div>
              </header>
            )}

            {activeTab === 'map' && (
              <div className="relative flex-1 overflow-hidden">
                <NagpurMap
                  results={results}
                  anchor={activeAnchor.coordinates}
                  anchorLabel={activeAnchor.label}
                  radiusKm={radiusKm}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  savedIds={savedIds}
                  checkedInIds={checkedInIds}
                  selectedAlertCircle={
                    selectedResult?.item.notifyRadiusM
                      ? {
                          coordinates: selectedResult.item.coordinates,
                          radiusM: selectedResult.item.notifyRadiusM,
                        }
                      : null
                  }
                  leftPaddingPx={12}
                  topPaddingPx={selectedResult ? 24 : 156}
                  bottomPaddingPx={70}
                  flyToTarget={flyToTarget}
                  onSelectItem={handleSelectItem}
                  onHoverItem={setHoveredId}
                />

                {!selectedResult && (
                  <>
                    <MapFiltersBar
                      allSpots={allSpots}
                      searchText={searchText}
                      onSearchChange={setSearchText}
                      onPickSpotFromSearch={handleJumpToPlaceById}
                      timeLens={timeLens}
                      onTimeLensChange={setTimeLens}
                      selectedCategories={selectedCategories}
                      onToggleCategory={handleToggleCategory}
                      onClearCategories={() => setSelectedCategories([])}
                      anchorId={anchorId}
                      onSelectAnchor={handleSelectAnchor}
                      onUseGps={handleUseGps}
                      gpsStatus={gpsStatus}
                      radiusKm={radiusKm}
                      onRadiusChange={setRadiusKm}
                      onOpenFestivalGuide={(festivalId) =>
                        setFestivalGuide({ open: true, festivalId })
                      }
                      onOpenPassport={() => {
                        setFestivalGuide({ open: false });
                        setActiveTab('me');
                      }}
                      savedCount={savedIds.length}
                    />

                    <div className="pointer-events-none absolute inset-x-2.5 top-[74px] z-10 sm:inset-x-3">
                      <MapStoryRings
                        compact
                        results={results}
                        selectedId={selectedId}
                        onSelectSpot={handleSelectItem}
                        onOpenFestivalLive={() =>
                          setFestivalGuide({
                            open: true,
                            festivalId: 'shobha-yatra',
                          })
                        }
                      />
                    </div>
                  </>
                )}

                {selectedResult ? (
                  <PlaceDetailSheet
                    layout="sheet"
                    result={selectedResult}
                    spotMoments={selectedSpotMoments}
                    isSaved={savedIds.includes(selectedResult.item.id)}
                    isCheckedIn={checkedInIds.includes(selectedResult.item.id)}
                    onToggleSave={handleToggleSave}
                    onCheckIn={handleCheckInSpot}
                    onOpenPlans={(id) => {
                      setPreselectedPlanSpotId(id);
                      setActiveTab('community');
                    }}
                    onOpenFestivalGuide={(festivalId) =>
                      setFestivalGuide({ open: true, festivalId })
                    }
                    onOpenFeedSpot={() => setActiveTab('feed')}
                    onClose={() => setSelectedId(null)}
                  />
                ) : (
                  <NearbyListDrawer
                    results={results}
                    expanded={listExpanded}
                    onToggleExpand={() => setListExpanded((v) => !v)}
                    onSelectItem={handleSelectItem}
                    anchorLabel={activeAnchor.label}
                    checkedInIds={checkedInIds}
                    onCheckIn={handleCheckInSpot}
                  />
                )}
              </div>
            )}

            {activeTab === 'feed' && (
              <FeedTab
                moments={moments}
                cheeredIds={cheeredIds}
                savedPlaceIds={savedIds}
                onToggleCheer={handleToggleCheer}
                onToggleSavePlace={handleToggleSave}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenAddMoment={() => setActiveTab('add')}
                onReportMoment={(momentId) => {
                  const target =
                    moments.find((m) => m.id === momentId) ?? null;
                  setReportTargetMoment(target);
                  setModerationModalOpen(true);
                }}
              />
            )}

            {activeTab === 'add' && (
              <AddTab
                spots={allSpots}
                onPublishMoment={handlePublishMoment}
                onPublishSpot={handlePublishSpot}
              />
            )}

            {(activeTab === 'community' || activeTab === 'plans') && (
              <CommunityTab
                broadcasts={communityBroadcasts}
                groups={allCommunityGroups}
                joinedClubIds={joinedClubIds}
                clubMessages={clubMessages}
                spots={allSpots}
                plans={plans}
                preselectedPlanSpotId={preselectedPlanSpotId}
                onClearPreselectedSpot={() => setPreselectedPlanSpotId(null)}
                onCreatePlan={handleCreatePlan}
                onUpdateMyReply={handleUpdateMyReply}
                onOpenFestivalTeaser={() =>
                  setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
                }
                anchorId={anchorId}
                anchorCoordinates={activeAnchor.coordinates}
                anchorLabel={activeAnchor.label}
                onSelectAnchor={handleSelectAnchor}
                onPublishBroadcast={handlePublishBroadcast}
                onToggleJoinClub={handleToggleJoinClub}
                onCreateClub={handleCreateClub}
                onSendClubMessage={handleSendClubMessage}
                onToggleChatPlanJoin={handleToggleChatPlanJoin}
                onViewOnMap={handleJumpToPlaceById}
              />
            )}

            {activeTab === 'me' && (
              <MeTab
                spots={allSpots}
                savedIds={savedIds}
                checkedInIds={checkedInIds}
                moments={moments}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenModerationDemo={() => {
                  setReportTargetMoment(null);
                  setModerationModalOpen(true);
                }}
                onResetDemo={handleResetDemo}
              />
            )}
          </>
        )}

        <ModerationModal
          open={moderationModalOpen}
          targetMoment={reportTargetMoment}
          cases={moderationCases}
          onClose={() => setModerationModalOpen(false)}
          onSubmitReport={handleSubmitReport}
          onResolveCase={handleResolveModerationCase}
        />

        <BottomNav
          activeTab={activeTab === 'plans' ? 'community' : activeTab}
          communityAlertCount={communityAlertsInRadius}
          onChangeTab={(tab) => {
            setFestivalGuide({ open: false });
            setActiveTab(tab);
          }}
        />
      </main>
    </div>
  );
}

export default App;
