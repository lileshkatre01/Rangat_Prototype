import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import maplibregl from 'maplibre-gl';
import {
  BellRing,
  CalendarCheck2,
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Plus,
  Radio,
  Trophy,
  Upload,
  Users,
  Utensils,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { NAGPUR_ANCHORS, NAGPUR_BOUNDS } from '../data/nagpurSeed';
import type {
  CommunityBroadcast,
  CommunityChatMessage,
  CommunityGroup,
  CommunityRadiusM,
  DiscoveryItem,
  LngLat,
  PlanItem,
  PlanReplyStatus,
} from '../types/rangat';
import {
  buildGoogleMapsDirectionsUrl,
  buildRadiusCircleGeoJSON,
  formatDistance,
  formatFreshness,
  haversineDistanceMeters,
} from '../utils/geo';
import {
  buildMomentBackdropSvg,
  formatBytesCompact,
  processMomentImage,
  type ProcessedPhotoResult,
} from '../utils/imageStrip';
import { CommunityChatPanel } from './CommunityChatPanel';
import { CommunityClubsPanel } from './CommunityClubsPanel';
import { PlansTab } from './PlansTab';
import { SmartImage } from './SmartImage';

interface CommunityTabProps {
  broadcasts: CommunityBroadcast[];
  groups: CommunityGroup[];
  joinedClubIds: string[];
  clubMessages: CommunityChatMessage[];
  spots: DiscoveryItem[];
  plans: PlanItem[];
  preselectedPlanSpotId: string | null;
  onClearPreselectedSpot: () => void;
  onCreatePlan: (plan: PlanItem) => void;
  onUpdateMyReply: (
    planId: string,
    status: PlanReplyStatus,
    noteChip: string,
  ) => void;
  onOpenFestivalTeaser: () => void;
  anchorId: string;
  anchorCoordinates: LngLat;
  anchorLabel: string;
  onSelectAnchor: (anchorId: string) => void;
  onPublishBroadcast: (broadcast: CommunityBroadcast) => void;
  onToggleJoinClub: (groupId: string) => void;
  onCreateClub: (group: CommunityGroup) => void;
  onSendClubMessage: (
    groupId: string,
    text: string,
    attachedPlan?: CommunityChatMessage['attachedPlan'],
  ) => void;
  onToggleChatPlanJoin: (messageId: string) => void;
  onViewOnMap: (spotId: string) => void;
}

const DEFAULT_STYLE_URL =
  import.meta.env.VITE_MAP_STYLE_URL ||
  'https://tiles.openfreemap.org/styles/liberty';

const OSM_RASTER_FALLBACK: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [{ id: 'osm-tiles', type: 'raster', source: 'osm' }],
};

const RADIUS_STEPS: CommunityRadiusM[] = [500, 1000, 2000, 5000];

const RADIUS_ESTIMATES: Record<CommunityRadiusM, number> = {
  500: 48,
  1000: 95,
  2000: 185,
  5000: 410,
};

const SAMPLE_MAHA_PHOTO =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Veg_Pulao_(Indian_fried_rice).jpg?width=800';

export function CommunityTab({
  broadcasts,
  groups,
  joinedClubIds,
  clubMessages,
  spots,
  plans,
  preselectedPlanSpotId,
  onClearPreselectedSpot,
  onCreatePlan,
  onUpdateMyReply,
  onOpenFestivalTeaser,
  anchorId,
  anchorCoordinates,
  anchorLabel,
  onSelectAnchor,
  onPublishBroadcast,
  onToggleJoinClub,
  onCreateClub,
  onSendClubMessage,
  onToggleChatPlanJoin,
  onViewOnMap,
}: CommunityTabProps) {
  const [subTab, setSubTab] = useState<'chat' | 'clubs' | 'plans' | 'alerts'>(
    preselectedPlanSpotId ? 'plans' : 'chat',
  );
  const [activeChatGroupId, setActiveChatGroupId] = useState<string>(
    groups[0]?.id ?? 'club-marathon',
  );
  const [composerOpen, setComposerOpen] = useState(false);

  useEffect(() => {
    if (preselectedPlanSpotId) {
      setSubTab('plans');
    }
  }, [preselectedPlanSpotId]);

  const [title, setTitle] = useState('');
  const [organizerName, setOrganizerName] = useState('Seva Mandal Volunteer');
  const [areaName, setAreaName] = useState('Mahal · Central Ave');
  const [menuNote, setMenuNote] = useState(
    'Menu: Veg fried rice, hot spiced curry, sweet boondi & chilled water.',
  );
  const [timingLabel, setTimingLabel] = useState('Serving Now · Till 4:00 PM');
  const [radiusStepIdx, setRadiusStepIdx] = useState(2); // 2000m
  const notifyRadiusM = RADIUS_STEPS[radiusStepIdx] ?? 2000;

  const [pinCoords, setPinCoords] = useState<LngLat>([79.1018, 21.1509]);
  const [processedPhoto, setProcessedPhoto] =
    useState<ProcessedPhotoResult | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const readyRef = useRef(false);

  const latestComposerRef = useRef({ pinCoords, notifyRadiusM });
  latestComposerRef.current = { pinCoords, notifyRadiusM };

  const syncRadiusLayer = () => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const source = map.getSource('comm-radius') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (source) {
      const { pinCoords: coords, notifyRadiusM: rad } =
        latestComposerRef.current;
      source.setData(buildRadiusCircleGeoJSON(coords, rad / 1000));
    }
  };

  useEffect(() => {
    if (subTab !== 'alerts' || !composerOpen) return;
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: DEFAULT_STYLE_URL,
      center: pinCoords,
      zoom: 12.6,
      minZoom: 10,
      maxBounds: NAGPUR_BOUNDS,
      attributionControl: false,
    });
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );
    mapRef.current = map;

    let fallbackUsed = false;
    const installLayers = () => {
      if (map.getSource('comm-radius')) {
        readyRef.current = true;
        syncRadiusLayer();
        return;
      }
      map.addSource('comm-radius', {
        type: 'geojson',
        data: buildRadiusCircleGeoJSON(
          latestComposerRef.current.pinCoords,
          latestComposerRef.current.notifyRadiusM / 1000,
        ),
      });
      map.addLayer({
        id: 'comm-radius-fill',
        type: 'fill',
        source: 'comm-radius',
        paint: { 'fill-color': '#D9561F', 'fill-opacity': 0.14 },
      });
      map.addLayer({
        id: 'comm-radius-line',
        type: 'line',
        source: 'comm-radius',
        paint: {
          'line-color': '#D9561F',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });
      readyRef.current = true;
    };

    map.on('style.load', installLayers);
    map.on('load', installLayers);
    map.on('error', () => {
      if (!readyRef.current && !fallbackUsed) {
        fallbackUsed = true;
        map.setStyle(OSM_RASTER_FALLBACK);
      }
    });

    const marker = new maplibregl.Marker({ color: '#D9561F' })
      .setLngLat(pinCoords)
      .addTo(map);
    markerRef.current = marker;

    map.on('click', (e) => {
      const next: LngLat = [
        Number(e.lngLat.lng.toFixed(5)),
        Number(e.lngLat.lat.toFixed(5)),
      ];
      setPinCoords(next);
      marker.setLngLat(next);
    });

    return () => {
      readyRef.current = false;
      marker.remove();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [composerOpen, subTab]);

  useEffect(() => {
    markerRef.current?.setLngLat(pinCoords);
    syncRadiusLayer();
  }, [pinCoords, notifyRadiusM]);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    try {
      const res = await processMomentImage(file);
      setProcessedPhoto(res);
    } catch {
      setPhotoError('Please choose a JPG or PNG image.');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const id = `comm-${Date.now()}`;
    const spotId = `comm-spot-${Date.now()}`;
    const cleanTitle = title.trim() || 'Community Mahaprasad Bhandara';
    const cleanArea = areaName.trim() || 'Nagpur';

    const fallbackSvg = buildMomentBackdropSvg(
      cleanTitle,
      cleanArea,
      '#D9561F',
      '#2E2A5B',
      'PRASAD',
    );

    const newBroadcast: CommunityBroadcast = {
      id,
      spotId,
      title: cleanTitle,
      organizerName: organizerName.trim() || 'Community Volunteer',
      areaName: cleanArea,
      coordinates: pinCoords,
      menuNote:
        menuNote.trim() ||
        'Menu: Veg fried rice, hot curry, prasad & drinking water.',
      notifyRadiusM,
      servingStatus: 'serving',
      timingLabel: timingLabel.trim() || 'Serving Now',
      imageUrl: processedPhoto?.fullDataUrl ?? SAMPLE_MAHA_PHOTO,
      fallbackImageUrl: fallbackSvg,
      minutesAgo: 0,
      notifiedCount: RADIUS_ESTIMATES[notifyRadiusM],
      isSampleData: true,
    };

    onPublishBroadcast(newBroadcast);
    setTitle('');
    setProcessedPhoto(null);
    setComposerOpen(false);
  };

  const enriched = useMemo(
    () =>
      broadcasts.map((item) => {
        const distanceM = haversineDistanceMeters(
          anchorCoordinates,
          item.coordinates,
        );
        const insideRadius = distanceM <= item.notifyRadiusM;
        return { item, distanceM, insideRadius };
      }),
    [broadcasts, anchorCoordinates],
  );

  const triggeredAlerts = enriched.filter((entry) => entry.insideRadius);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-background">
      <Tabs
        value={subTab}
        onValueChange={(v) => {
          if (v === 'chat' || v === 'clubs' || v === 'plans' || v === 'alerts') {
            setSubTab(v);
          }
        }}
        className="flex flex-1 flex-col gap-0 overflow-hidden"
      >
        <header className="shrink-0 border-b border-border bg-card px-4 pb-3 pt-3.5">
          <div className="mx-auto max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-semibold tracking-tight text-foreground">
                    Nagpur Clubs &amp; Chat
                  </h1>
                  <Badge
                    variant="secondary"
                    className="rounded-md bg-[#2E2A5B]/10 text-[10px] font-semibold text-[#2E2A5B]"
                  >
                    {joinedClubIds.length} Joined
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  1-tap group chat, Nagpur clubs, shared plans &amp; Mahaprasad alerts
                </p>
              </div>

              {subTab === 'alerts' ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setComposerOpen((v) => !v)}
                  className="h-8 rounded-lg bg-[#D9561F] px-3 text-xs font-semibold text-white hover:bg-[#c24a18]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{composerOpen ? 'Close Form' : 'Post Mahaprasad'}</span>
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setSubTab(subTab === 'chat' ? 'clubs' : 'chat')
                  }
                  className="h-8 rounded-lg px-3 text-xs font-semibold"
                >
                  {subTab === 'chat' ? (
                    <>
                      <Trophy className="h-3.5 w-3.5 text-[#D9561F]" />
                      <span>Browse Clubs</span>
                    </>
                  ) : (
                    <>
                      <MessageSquare className="h-3.5 w-3.5 text-[#D9561F]" />
                      <span>Group Chat</span>
                    </>
                  )}
                </Button>
              )}
            </div>

            <TabsList className="mt-3 grid h-9 w-full grid-cols-4 rounded-lg bg-muted p-1">
              <TabsTrigger
                value="chat"
                className="gap-1 rounded-md px-1.5 text-xs font-semibold"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Chat</span>
              </TabsTrigger>
              <TabsTrigger
                value="clubs"
                className="gap-1 rounded-md px-1.5 text-xs font-semibold"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Clubs ({groups.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="plans"
                className="gap-1 rounded-md px-1.5 text-xs font-semibold"
              >
                <CalendarCheck2 className="h-3.5 w-3.5" />
                <span>Plans ({plans.length})</span>
              </TabsTrigger>
              <TabsTrigger
                value="alerts"
                className="gap-1 rounded-md px-1.5 text-xs font-semibold"
              >
                <BellRing className="h-3.5 w-3.5" />
                <span>Prasad</span>
                {triggeredAlerts.length > 0 && (
                  <Badge className="h-4 min-w-4 rounded-sm bg-[#D9561F] px-1 text-[10px] font-bold text-white">
                    {triggeredAlerts.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-muted/25 p-3.5 sm:p-5">
          <div className="@container mx-auto max-w-4xl">
            <TabsContent value="chat" className="mt-0">
              <CommunityChatPanel
                groups={groups}
                activeGroupId={activeChatGroupId}
                joinedClubIds={joinedClubIds}
                messages={clubMessages}
                spots={spots}
                onSelectGroup={setActiveChatGroupId}
                onToggleJoin={onToggleJoinClub}
                onSendMessage={onSendClubMessage}
                onTogglePlanJoin={onToggleChatPlanJoin}
                onViewOnMap={onViewOnMap}
              />
            </TabsContent>

            <TabsContent value="clubs" className="mt-0">
              <CommunityClubsPanel
                groups={groups}
                joinedClubIds={joinedClubIds}
                messages={clubMessages}
                onToggleJoin={onToggleJoinClub}
                onOpenChat={(groupId) => {
                  setActiveChatGroupId(groupId);
                  setSubTab('chat');
                }}
                onCreateClub={(group) => {
                  onCreateClub(group);
                  setActiveChatGroupId(group.id);
                  setSubTab('chat');
                }}
                onViewOnMap={onViewOnMap}
              />
            </TabsContent>

            <TabsContent value="plans" className="mt-0">
              <PlansTab
                embedded
                plans={plans}
                spots={spots}
                preselectedSpotId={preselectedPlanSpotId}
                onClearPreselectedSpot={onClearPreselectedSpot}
                onCreatePlan={onCreatePlan}
                onUpdateMyReply={onUpdateMyReply}
                onJumpToPlace={onViewOnMap}
                onOpenFestivalTeaser={onOpenFestivalTeaser}
              />
            </TabsContent>

            <TabsContent value="alerts" className="mt-0 space-y-4">
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-card p-3 shadow-2xs">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Test alert radius at:
                </span>
                {NAGPUR_ANCHORS.map((anchor) => {
                  const active = anchorId === anchor.id;
                  return (
                    <Button
                      key={anchor.id}
                      type="button"
                      size="xs"
                      variant={active ? 'default' : 'outline'}
                      onClick={() => onSelectAnchor(anchor.id)}
                      className={`h-6 rounded-md px-2.5 text-[11px] font-medium ${
                        active
                          ? 'bg-[#D6246E] text-white hover:bg-[#b51c5b]'
                          : ''
                      }`}
                    >
                      {anchor.label.split(' / ')[0]}
                    </Button>
                  );
                })}
              </div>

              {/* Live Radius Notification Alert */}
          {triggeredAlerts.length > 0 ? (
            <Alert className="rounded-xl border-[#D9561F]/30 bg-gradient-to-r from-[#FFF5F0] to-card p-4 shadow-xs">
              <BellRing className="size-5 text-[#D9561F]" />
              <AlertTitle className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#B24112]">
                <span>
                  Nearby Notification Triggered ({triggeredAlerts.length} inside
                  radius of {anchorLabel})
                </span>
                <Badge
                  variant="secondary"
                  className="rounded-md bg-[#0F7A6C]/12 text-[10px] font-semibold text-[#0B6156]"
                >
                  Push Preview
                </Badge>
              </AlertTitle>
              <AlertDescription className="mt-1 space-y-2 text-xs text-foreground">
                <p className="font-semibold">
                  {triggeredAlerts[0].item.title} ·{' '}
                  {formatDistance(triggeredAlerts[0].distanceM)} away
                </p>
                <p className="text-muted-foreground">
                  {triggeredAlerts[0].item.menuNote}
                </p>
                <div className="flex gap-2 pt-0.5">
                  <Button
                    type="button"
                    size="xs"
                    onClick={() => onViewOnMap(triggeredAlerts[0].item.spotId)}
                    className="h-7 rounded-md px-3 text-[11px] font-medium"
                  >
                    Open on Map
                  </Button>
                  <Button
                    size="xs"
                    variant="outline"
                    nativeButton={false}
                    className="h-7 rounded-md px-3 text-[11px] font-medium"
                    render={
                      <a
                        href={buildGoogleMapsDirectionsUrl(
                          triggeredAlerts[0].item.coordinates,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      />
                    }
                  >
                    <span>Directions</span>
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </div>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="rounded-2xl bg-card px-4 py-3">
              <AlertDescription className="text-xs text-muted-foreground">
                No active Bhandara alerts cover <strong>{anchorLabel}</strong>{' '}
                within their chosen radius. Switch location above to{' '}
                <strong>Mahal</strong> or <strong>Sitabuldi</strong> to see the
                radius notification trigger.
              </AlertDescription>
            </Alert>
          )}

          {/* Post Mahaprasad Form */}
          {composerOpen && (
            <Card className="rounded-xl border-[#D9561F]/25 py-0 shadow-sm">
              <CardContent className="p-4 sm:p-5">
                <form
                  onSubmit={handleSubmit}
                  className="grid gap-4 @xl:grid-cols-2"
                >
                  <div className="space-y-3">
                    <h2 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <Utensils className="h-4 w-4 text-[#D9561F]" />
                      <span>Broadcast Mahaprasad Bhandara</span>
                    </h2>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-muted-foreground">
                        Event / Temple Name
                      </Label>
                      <Input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g., Hanuman Mandir Mahaprasad Bhandara"
                        className="h-9 rounded-lg text-xs font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium text-muted-foreground">
                          Locality
                        </Label>
                        <Input
                          type="text"
                          value={areaName}
                          onChange={(e) => setAreaName(e.target.value)}
                          className="h-9 rounded-lg text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium text-muted-foreground">
                          Organizer / Samiti
                        </Label>
                        <Input
                          type="text"
                          value={organizerName}
                          onChange={(e) => setOrganizerName(e.target.value)}
                          className="h-9 rounded-lg text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[11px] font-medium text-muted-foreground">
                        Menu / Food Note
                      </Label>
                      <Textarea
                        rows={2}
                        value={menuNote}
                        onChange={(e) => setMenuNote(e.target.value)}
                        placeholder="Menu: Fried rice, curry, boondi & drinking water…"
                        className="rounded-lg text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-medium text-muted-foreground">
                        Serving Photo (EXIF GPS stripped)
                      </Label>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          nativeButton={false}
                          size="sm"
                          className="h-8 rounded-lg px-3 text-xs font-medium"
                          render={<label className="cursor-pointer" />}
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload Meal Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            onChange={handlePhotoUpload}
                            className="hidden"
                          />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setProcessedPhoto(null)}
                          className="h-8 rounded-lg px-3 text-xs font-medium"
                        >
                          <Camera className="h-3.5 w-3.5 text-[#D9561F]" />
                          <span>Sample Fried Rice Photo</span>
                        </Button>
                      </div>
                      {photoError && (
                        <p className="text-[11px] font-semibold text-[#B33A62]">
                          {photoError}
                        </p>
                      )}
                      {processedPhoto && (
                        <p className="text-[11px] font-semibold text-[#0B6156]">
                          Ready ({formatBytesCompact(processedPhoto.fullBytes)} ·
                          EXIF removed)
                        </p>
                      )}
                    </div>

                    <Input
                      type="text"
                      value={timingLabel}
                      onChange={(e) => setTimingLabel(e.target.value)}
                      className="h-9 rounded-xl bg-muted/50 text-xs"
                    />
                  </div>

                  {/* Pin + Shadcn Slider for Notification Radius */}
                  <div className="flex flex-col space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-1.5 text-xs font-bold">
                        <Radio className="h-3.5 w-3.5 text-[#D9561F]" />
                        <span>Tap Map &amp; Set Radius</span>
                      </Label>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {pinCoords[1].toFixed(3)}, {pinCoords[0].toFixed(3)}
                      </Badge>
                    </div>

                    <div className="h-44 overflow-hidden rounded-2xl border border-border">
                      <div ref={mapContainerRef} className="h-full w-full" />
                    </div>

                    <div className="space-y-2 rounded-2xl bg-muted/50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          Notification Radius
                        </span>
                        <Badge className="bg-[#D9561F] text-white">
                          {notifyRadiusM >= 1000
                            ? `${notifyRadiusM / 1000} km`
                            : `${notifyRadiusM} m`}
                        </Badge>
                      </div>

                      <Slider
                        min={0}
                        max={3}
                        step={1}
                        value={[radiusStepIdx]}
                        onValueChange={(vals) => {
                          const next = Array.isArray(vals) ? vals[0] : vals;
                          if (typeof next === 'number') setRadiusStepIdx(next);
                        }}
                        className="[&_[data-slot=slider-range]]:bg-[#D9561F]"
                      />

                      <div className="flex justify-between text-[10px] font-semibold text-muted-foreground">
                        <span>500 m</span>
                        <span>1 km</span>
                        <span>2 km</span>
                        <span>5 km</span>
                      </div>

                      <p className="text-[11px] font-medium text-[#0B6156]">
                        Alerts ~{RADIUS_ESTIMATES[notifyRadiusM]} nearby Nagpur
                        users inside{' '}
                        {notifyRadiusM >= 1000
                          ? `${notifyRadiusM / 1000} km`
                          : `${notifyRadiusM} m`}
                        .
                      </p>
                    </div>

                    <Button
                      type="submit"
                      className="mt-auto h-10 w-full rounded-xl bg-[#D9561F] text-xs font-bold text-white hover:bg-[#c24a18]"
                    >
                      <BellRing className="h-4 w-4" />
                      <span>Post Card &amp; Notify Nearby</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {/* Small Mahaprasad & Community Cards Grid */}
          <div className="grid gap-3.5 @lg:grid-cols-2 @3xl:grid-cols-3">
            {enriched.map(({ item, distanceM, insideRadius }) => {
              const radiusLabel =
                item.notifyRadiusM >= 1000
                  ? `${item.notifyRadiusM / 1000} km`
                  : `${item.notifyRadiusM} m`;

              return (
                <Card
                  key={item.id}
                  className="gap-0 overflow-hidden rounded-xl border border-border py-0 shadow-xs transition hover:shadow-sm"
                >
                  <div className="relative h-32 w-full">
                    <SmartImage
                      src={item.imageUrl}
                      fallbackSrc={item.fallbackImageUrl}
                      alt={item.title}
                      className="h-full w-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                    <Badge
                      className={`absolute left-2.5 top-2.5 rounded-md border-0 text-[10px] font-semibold text-white ${
                        item.servingStatus === 'serving'
                          ? 'bg-[#0F7A6C]'
                          : 'bg-amber-600'
                      }`}
                    >
                      {item.timingLabel}
                    </Badge>
                    <Badge
                      variant="secondary"
                      className="absolute right-2.5 top-2.5 rounded-md bg-background/95 text-[10px] font-semibold text-[#B24112]"
                    >
                      {radiusLabel} radius
                    </Badge>
                    <p className="absolute bottom-2 left-2.5 right-2.5 truncate text-xs font-semibold text-white">
                      {item.title}
                    </p>
                  </div>

                  <CardContent className="flex flex-1 flex-col p-3.5 pb-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                      <span className="flex items-center gap-1 truncate text-muted-foreground">
                        <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                        {item.areaName}
                      </span>
                      <span
                        className={`shrink-0 font-semibold ${
                          insideRadius
                            ? 'text-[#D9561F]'
                            : 'text-muted-foreground'
                        }`}
                      >
                        {formatDistance(distanceM)}
                      </span>
                    </div>

                    <p className="mt-2 rounded-lg border border-border/60 bg-muted/40 p-2.5 text-xs leading-relaxed text-foreground">
                      {item.menuNote}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-primary" />
                        {item.notifiedCount} alerted
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#0F7A6C]" />
                        {formatFreshness(item.minutesAgo)}
                      </span>
                    </div>
                  </CardContent>

                  <Separator />

                  <CardFooter className="grid grid-cols-2 gap-1.5 bg-muted/20 p-2.5">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onViewOnMap(item.spotId)}
                      className="h-8 rounded-lg text-[11px] font-medium"
                    >
                      Show on Map
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      nativeButton={false}
                      className="h-8 rounded-lg text-[11px] font-medium"
                      render={
                        <a
                          href={buildGoogleMapsDirectionsUrl(item.coordinates)}
                          target="_blank"
                          rel="noopener noreferrer"
                        />
                      }
                    >
                      <span>Directions</span>
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
          </TabsContent>
        </div>
      </div>
      </Tabs>
    </div>
  );
}
