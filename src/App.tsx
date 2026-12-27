import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Command as CommandIcon,
  Flame,
  MapPin,
  Monitor,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { MeTab } from './components/MeTab';
import { ModerationModal } from './components/ModerationModal';
import { NagpurMap } from './components/NagpurMap';
import { NearbyListDrawer } from './components/NearbyListDrawer';
import { PlaceDetailSheet } from './components/PlaceDetailSheet';
import { PlansTab } from './components/PlansTab';
import { SmartImage } from './components/SmartImage';
import {
  COMMUNITY_SAMPLE_BROADCASTS,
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
  loadCommunityBroadcasts,
  loadCustomSpots,
  loadMoments,
  loadPlans,
  loadSavedItemIds,
  persistCheckedInIds,
  persistCheeredIds,
  persistCommunityBroadcasts,
  persistCustomSpots,
  persistMoments,
  persistPlans,
  persistSavedItemIds,
  resetAllDemoStorage,
  type DiscoveryResult,
} from './data/repository';
import type {
  Category,
  CommunityBroadcast,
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
    setSidebarOpen(true);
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
    setSidebarOpen(true);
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

  const handleResetDemo = () => {
    resetAllDemoStorage();
    setCustomSpots([]);
    setCommunityBroadcasts(COMMUNITY_SAMPLE_BROADCASTS);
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
      description="Jump to any spot, Mahaprasad Bhandara, or Festival route"
    >
      <Command className="rounded-xl">
        <CommandInput placeholder="Search Futala, Mahaprasad, Shobha Yatra, VNIT…" />
        <CommandList>
          <CommandEmpty>No Nagpur places found.</CommandEmpty>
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
                <MapPin className="h-4 w-4 text-[#D9561F]" />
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
      <div className="relative h-screen w-screen overflow-hidden bg-muted">
        {commandPalette}

        {/* Top Floating App Bar */}
        <header className="pointer-events-none absolute inset-x-3 top-3 z-30 flex items-center justify-between gap-2">
          {/* Left Brand Pill */}
          <div className="pointer-events-auto flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-card/95 px-3 shadow-md ring-1 ring-border backdrop-blur-md">
            <img
              src="./rangat-logo.png"
              alt="Rangat"
              className="h-6 w-auto shrink-0 object-contain"
            />
            <Separator orientation="vertical" className="h-4 shrink-0" />
            <Badge
              variant="secondary"
              className="h-5 px-2 text-[10px] font-bold 2xl:hidden"
            >
              Nagpur
            </Badge>
            <span className="hidden text-xs font-semibold text-muted-foreground 2xl:inline">
              Nagpur · Sample Data
            </span>
          </div>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Primary navigation"
            className="pointer-events-auto flex h-10 min-w-0 shrink-0 items-center gap-0.5 rounded-full bg-card/95 p-1 shadow-md ring-1 ring-border backdrop-blur-md"
          >
            {(
              [
                { id: 'map', label: 'Explore' },
                { id: 'feed', label: 'Moments' },
                { id: 'add', label: 'Add' },
                { id: 'plans', label: 'Plans' },
                { id: 'community', label: 'Community' },
                { id: 'me', label: 'Passport' },
              ] as const
            ).map((item) => {
              const isActive = !festivalGuide.open && activeTab === item.id;
              return (
                <Button
                  key={item.id}
                  type="button"
                  size="sm"
                  variant={isActive ? 'default' : 'ghost'}
                  onClick={() => {
                    setFestivalGuide({ open: false });
                    setActiveTab(item.id);
                  }}
                  className="shrink-0 whitespace-nowrap rounded-full px-2 text-xs font-bold xl:px-3"
                >
                  <span>{item.label}</span>
                  {item.id === 'community' && communityAlertsInRadius > 0 && (
                    <Badge
                      className={`h-4 min-w-4 px-1 text-[10px] font-extrabold ${
                        isActive
                          ? 'bg-[#D9561F] text-white'
                          : 'bg-[#D9561F]/15 text-[#B24112]'
                      }`}
                    >
                      {communityAlertsInRadius}
                    </Badge>
                  )}
                </Button>
              );
            })}

            <Button
              type="button"
              size="sm"
              variant={festivalGuide.open ? 'default' : 'secondary'}
              onClick={() =>
                setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
              }
              className={`shrink-0 whitespace-nowrap rounded-full px-2 text-xs font-bold xl:px-3 ${
                festivalGuide.open
                  ? 'bg-[#D9561F] text-white hover:bg-[#c24a18]'
                  : 'bg-[#D9561F]/10 text-[#B24112] hover:bg-[#D9561F]/18'
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>
              <Flame className="h-3.5 w-3.5" />
              <span>Festival Live</span>
            </Button>
          </nav>

          {/* Right Utility Pill */}
          <div className="pointer-events-auto flex h-10 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full bg-card/95 p-1 shadow-md ring-1 ring-border backdrop-blur-md">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setCommandOpen(true)}
                    aria-label="Quick Search Nagpur (Ctrl+K)"
                    className="rounded-full px-2 text-xs font-semibold text-muted-foreground"
                  />
                }
              >
                <CommandIcon className="h-3.5 w-3.5" />
                <span className="hidden 2xl:inline">Ctrl+K</span>
              </TooltipTrigger>
              <TooltipContent>Quick Search Nagpur (Ctrl+K)</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setReportTargetMoment(moments[0] ?? null);
                      setModerationModalOpen(true);
                    }}
                    aria-label="Moderation and Safety Queue"
                    className="rounded-full px-2 text-xs font-semibold text-muted-foreground"
                  />
                }
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A6C]" />
                <span className="hidden 2xl:inline">Safety</span>
              </TooltipTrigger>
              <TooltipContent>Moderation &amp; IT Rules Queue</TooltipContent>
            </Tooltip>

            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setMobilePreview(true)}
              className="rounded-full px-2.5 text-xs font-bold xl:px-3"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Mobile View</span>
              <span className="xl:hidden">Mobile</span>
            </Button>
          </div>
        </header>

        {/* Full-Bleed Nagpur Map Layer */}
        <div className="h-full w-full">
          <NagpurMap
            results={results}
            anchor={activeAnchor.coordinates}
            anchorLabel={activeAnchor.label}
            radiusKm={radiusKm}
            selectedId={selectedId}
            hoveredId={hoveredId}
            selectedAlertCircle={
              selectedResult?.item.notifyRadiusM
                ? {
                    coordinates: selectedResult.item.coordinates,
                    radiusM: selectedResult.item.notifyRadiusM,
                  }
                : null
            }
            leftPaddingPx={showExploreMap && sidebarOpen ? 420 : 20}
            topPaddingPx={76}
            bottomPaddingPx={16}
            flyToTarget={flyToTarget}
            onSelectItem={handleSelectItem}
            onHoverItem={setHoveredId}
          />
        </div>

        {/* Left Floating Explore Panel */}
        {showExploreMap && (
          <>
            {sidebarOpen ? (
              <aside className="absolute bottom-4 left-4 top-[72px] z-20 flex w-[395px] flex-col overflow-hidden rounded-3xl bg-card/97 shadow-2xl ring-1 ring-border backdrop-blur-md">
                {selectedResult ? (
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
                      setActiveTab('plans');
                    }}
                    onOpenFestivalGuide={(festivalId) =>
                      setFestivalGuide({ open: true, festivalId })
                    }
                    onOpenFeedSpot={() => setActiveTab('feed')}
                    onClose={() => setSelectedId(null)}
                  />
                ) : (
                  <>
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

                    <div className="flex items-center justify-between border-b border-border px-4 py-2 text-xs">
                      <span className="font-bold text-foreground">
                        {results.length}{' '}
                        {results.length === 1 ? 'spot' : 'spots'} around{' '}
                        {activeAnchor.label}
                      </span>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => setSidebarOpen(false)}
                        className="text-xs font-semibold text-muted-foreground"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </Button>
                    </div>

                    <ScrollArea className="flex-1">
                      <div className="divide-y divide-border">
                        {results.length === 0 ? (
                          <div className="px-6 py-10 text-center text-xs text-muted-foreground">
                            No spots match these filters. Try widening the
                            radius or clearing a category.
                          </div>
                        ) : (
                          results.map(({ item, distanceMeters }) => {
                            const meta = CATEGORY_META[item.category];
                            const { Icon } = meta;
                            const isHovered = hoveredId === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectItem(item.id)}
                                onMouseEnter={() => setHoveredId(item.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                className={`flex w-full items-center gap-3 p-3.5 text-left transition ${
                                  isHovered
                                    ? 'bg-muted/60'
                                    : 'hover:bg-muted/40'
                                }`}
                              >
                                <SmartImage
                                  src={item.imageUrl}
                                  fallbackSrc={item.fallbackImageUrl}
                                  alt={item.title}
                                  className="h-16 w-20 shrink-0 rounded-2xl"
                                />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1.5">
                                    <span
                                      className={`inline-flex items-center gap-1 text-[11px] font-bold ${meta.textClass}`}
                                    >
                                      <Icon className="h-3 w-3" />
                                      {meta.label}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[#0B6156]">
                                      <Clock className="h-2.5 w-2.5" />
                                      {formatFreshness(
                                        item.freshnessMinutesAgo,
                                      )}
                                    </span>
                                  </div>
                                  <p className="mt-0.5 truncate text-xs font-extrabold text-foreground">
                                    {item.title}
                                  </p>
                                  <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                                    <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                                    {item.areaName} ·{' '}
                                    {formatDistance(distanceMeters)}
                                  </p>
                                  <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                                    {item.crowd} ·{' '}
                                    {item.priceInr && item.priceInr > 0
                                      ? `~₹${item.priceInr}`
                                      : 'Free'}
                                  </p>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </ScrollArea>
                  </>
                )}
              </aside>
            ) : (
              <Button
                type="button"
                variant="secondary"
                onClick={() => setSidebarOpen(true)}
                className="absolute left-4 top-[72px] z-20 rounded-full bg-card px-4 py-2 text-xs font-bold shadow-lg ring-1 ring-border"
              >
                <span>Show Nagpur spots ({results.length})</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            )}
          </>
        )}

        {/* Non-Map Full Views on Desktop */}
        {!showExploreMap && (
          <div className="absolute inset-0 z-20 flex flex-col bg-muted/40 pt-[64px]">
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
            ) : activeTab === 'plans' ? (
              <PlansTab
                plans={plans}
                spots={allSpots}
                preselectedSpotId={preselectedPlanSpotId}
                onClearPreselectedSpot={() => setPreselectedPlanSpotId(null)}
                onCreatePlan={handleCreatePlan}
                onUpdateMyReply={handleUpdateMyReply}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenFestivalTeaser={() =>
                  setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
                }
              />
            ) : activeTab === 'community' ? (
              <CommunityTab
                broadcasts={communityBroadcasts}
                anchorId={anchorId}
                anchorCoordinates={activeAnchor.coordinates}
                anchorLabel={activeAnchor.label}
                onSelectAnchor={handleSelectAnchor}
                onPublishBroadcast={handlePublishBroadcast}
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
          onClick={() => setMobilePreview(false)}
          className="fixed right-5 top-5 z-50 rounded-full px-4 py-2 text-xs font-bold shadow-xl"
        >
          <Monitor className="h-3.5 w-3.5" />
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
            {activeTab === 'map' && (
              <div className="relative flex-1 overflow-hidden">
                <NagpurMap
                  results={results}
                  anchor={activeAnchor.coordinates}
                  anchorLabel={activeAnchor.label}
                  radiusKm={radiusKm}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  selectedAlertCircle={
                    selectedResult?.item.notifyRadiusM
                      ? {
                          coordinates: selectedResult.item.coordinates,
                          radiusM: selectedResult.item.notifyRadiusM,
                        }
                      : null
                  }
                  leftPaddingPx={12}
                  topPaddingPx={180}
                  bottomPaddingPx={70}
                  flyToTarget={flyToTarget}
                  onSelectItem={handleSelectItem}
                  onHoverItem={setHoveredId}
                />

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
                />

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
                      setActiveTab('plans');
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

            {activeTab === 'plans' && (
              <PlansTab
                plans={plans}
                spots={allSpots}
                preselectedSpotId={preselectedPlanSpotId}
                onClearPreselectedSpot={() => setPreselectedPlanSpotId(null)}
                onCreatePlan={handleCreatePlan}
                onUpdateMyReply={handleUpdateMyReply}
                onJumpToPlace={handleJumpToPlaceById}
                onOpenFestivalTeaser={() =>
                  setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
                }
              />
            )}

            {activeTab === 'community' && (
              <CommunityTab
                broadcasts={communityBroadcasts}
                anchorId={anchorId}
                anchorCoordinates={activeAnchor.coordinates}
                anchorLabel={activeAnchor.label}
                onSelectAnchor={handleSelectAnchor}
                onPublishBroadcast={handlePublishBroadcast}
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
          activeTab={activeTab}
          savedCount={savedIds.length}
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
