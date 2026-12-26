import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  MapPin,
  Monitor,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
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
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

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
      setToastMessage('Already checked in here — stamp updated in Passport.');
      return;
    }
    const next = [...checkedInIds, id];
    setCheckedInIds(next);
    persistCheckedInIds(next);
    setToastMessage('Checked in! Passport updated (1h friend delay active).');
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
    setToastMessage('Moment shared to the 24h Nagpur feed!');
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
    setToastMessage(`"${spot.title}" is now live on the Nagpur map!`);
  };

  const handleCreatePlan = (plan: PlanItem) => {
    setPlans((prev) => {
      const next = [plan, ...prev];
      persistPlans(next);
      return next;
    });
    setToastMessage('Plan created — ready to share on WhatsApp!');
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
    setToastMessage('Hidden from feed & logged for moderator review.');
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
      setToastMessage(
        `Notification triggered! "${broadcast.title}" is within ${radiusLabel} of ${activeAnchor.label}.`,
      );
    } else {
      setToastMessage(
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
    setToastMessage('Preview data reset.');
  };

  // =========================================================
  // DESKTOP FULL-BLEED INTERACTIVE WEB APP
  // =========================================================
  if (useDesktopShell) {
    const showExploreMap = activeTab === 'map' && !festivalGuide.open;

    return (
      <div className="relative h-screen w-screen overflow-hidden bg-slate-100">
        {/* Top Floating App Bar */}
        <header className="pointer-events-none absolute inset-x-4 top-3 z-30 flex items-center justify-between gap-3">
          {/* Left Brand Pill */}
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-white/95 py-1.5 pl-3.5 pr-4 shadow-md ring-1 ring-black/6 backdrop-blur-md">
            <img
              src="./rangat-logo.png"
              alt="Rangat"
              className="h-7 w-auto shrink-0 object-contain"
            />
            <span className="h-4 w-px bg-slate-200" />
            <span className="text-xs font-semibold text-slate-500">
              Nagpur · Sample Data
            </span>
          </div>

          {/* Center Navigation Pill */}
          <nav
            aria-label="Primary navigation"
            className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-md ring-1 ring-black/6 backdrop-blur-md"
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
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setFestivalGuide({ open: false });
                    setActiveTab(item.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    isActive
                      ? 'bg-[#2E2A5B] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#18172B]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.id === 'community' && communityAlertsInRadius > 0 && (
                    <span
                      className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-extrabold ${
                        isActive
                          ? 'bg-[#D9561F] text-white'
                          : 'bg-[#D9561F]/15 text-[#B24112]'
                      }`}
                    >
                      {communityAlertsInRadius}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() =>
                setFestivalGuide({ open: true, festivalId: 'shobha-yatra' })
              }
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                festivalGuide.open
                  ? 'bg-[#D9561F] text-white shadow-xs'
                  : 'bg-[#D9561F]/10 text-[#B24112] hover:bg-[#D9561F]/18'
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>
              <Flame className="h-3.5 w-3.5" />
              <span>Festival Live</span>
            </button>
          </nav>

          {/* Right Utility Pill */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-md ring-1 ring-black/6 backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                setReportTargetMoment(moments[0] ?? null);
                setModerationModalOpen(true);
              }}
              title="Safety & Moderation Inspector"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#18172B]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#0F7A6C]" />
              <span className="hidden xl:inline">Safety</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePreview(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#18172B] hover:bg-slate-200"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile View</span>
            </button>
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
              <aside className="absolute bottom-4 left-4 top-[72px] z-20 flex w-[395px] flex-col overflow-hidden rounded-3xl bg-white/97 shadow-2xl ring-1 ring-black/8 backdrop-blur-md">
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

                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2 text-xs">
                      <span className="font-bold text-[#18172B]">
                        {results.length}{' '}
                        {results.length === 1 ? 'spot' : 'spots'} around{' '}
                        {activeAnchor.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#18172B]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </button>
                    </div>

                    <div className="flex-1 divide-y divide-slate-100 overflow-y-auto">
                      {results.length === 0 ? (
                        <div className="px-6 py-10 text-center text-xs text-slate-500">
                          No spots match these filters. Try widening the radius
                          or clearing a category.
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
                                isHovered ? 'bg-slate-50' : 'hover:bg-slate-50/80'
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
                                    {formatFreshness(item.freshnessMinutesAgo)}
                                  </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs font-extrabold text-[#18172B]">
                                  {item.title}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-slate-500">
                                  <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                                  {item.areaName} ·{' '}
                                  {formatDistance(distanceMeters)}
                                </p>
                                <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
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
                  </>
                )}
              </aside>
            ) : (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="absolute left-4 top-[72px] z-20 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#18172B] shadow-lg ring-1 ring-black/8 hover:bg-slate-50"
              >
                <span>Show Nagpur spots ({results.length})</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </>
        )}

        {/* Non-Map Full Views on Desktop */}
        {!showExploreMap && (
          <div className="absolute inset-0 z-20 flex flex-col bg-slate-50 pt-[64px]">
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

        {toastMessage && (
          <div className="pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#18172B] px-5 py-2.5 text-xs font-semibold text-white shadow-2xl">
            {toastMessage}
          </div>
        )}

        {moderationModalOpen && (
          <ModerationModal
            targetMoment={reportTargetMoment}
            cases={moderationCases}
            onClose={() => setModerationModalOpen(false)}
            onSubmitReport={handleSubmitReport}
            onResolveCase={handleResolveModerationCase}
          />
        )}
      </div>
    );
  }

  // =========================================================
  // MOBILE NATIVE VIEW (OR TOGGLED MOBILE PREVIEW ON DESKTOP)
  // =========================================================
  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-100 md:p-4">
      {isDesktop && (
        <button
          type="button"
          onClick={() => setMobilePreview(false)}
          className="fixed right-5 top-5 z-50 inline-flex items-center gap-1.5 rounded-full bg-[#2E2A5B] px-4 py-2 text-xs font-bold text-white shadow-xl hover:bg-[#232049]"
        >
          <Monitor className="h-3.5 w-3.5" />
          <span>Back to Full Map</span>
        </button>
      )}

      <main className="relative flex h-full w-full flex-col overflow-hidden bg-white shadow-2xl md:h-[820px] md:max-h-[94vh] md:max-w-[420px] md:rounded-[34px] md:ring-8 md:ring-slate-900/10">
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

        {toastMessage && (
          <div className="pointer-events-none absolute inset-x-4 bottom-20 z-50 rounded-full bg-[#18172B] px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xl">
            {toastMessage}
          </div>
        )}

        {moderationModalOpen && (
          <ModerationModal
            targetMoment={reportTargetMoment}
            cases={moderationCases}
            onClose={() => setModerationModalOpen(false)}
            onSubmitReport={handleSubmitReport}
            onResolveCase={handleResolveModerationCase}
          />
        )}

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
