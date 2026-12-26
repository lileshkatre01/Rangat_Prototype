import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import {
  ArrowLeft,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  Cross,
  DoorOpen,
  Droplets,
  ExternalLink,
  Languages,
  MapPin,
  Navigation,
  PhoneCall,
  Radio,
  ShieldAlert,
  Sparkles,
  TrainFront,
  Users,
  WifiOff,
} from 'lucide-react';
import { FESTIVAL_ROUTES } from '../data/festivalSeed';
import { NAGPUR_BOUNDS } from '../data/nagpurSeed';
import type { AmenityType, FestivalAmenity } from '../types/rangat';
import { buildGoogleMapsDirectionsUrl } from '../utils/geo';
import { SmartImage } from './SmartImage';

interface FestivalGuideViewProps {
  initialFestivalId?: string;
  onBackToMap: () => void;
}

type CrowdState = 'calm' | 'busy' | 'packed';
type HeartbeatState = 'moving' | 'aarti_pause' | 'stale_delay';
type StoryLang = 'en' | 'mr' | 'hi';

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

const AMENITY_META: Record<
  AmenityType,
  { label: string; Icon: typeof Droplets; colorHex: string }
> = {
  water: { label: 'Water', Icon: Droplets, colorHex: '#0284C7' },
  toilet: { label: 'Restrooms', Icon: Users, colorHex: '#6D28D9' },
  exit: { label: 'Exits', Icon: DoorOpen, colorHex: '#0F7A6C' },
  parking: { label: 'Parking', Icon: Car, colorHex: '#475569' },
  metro: { label: 'Metro', Icon: TrainFront, colorHex: '#2E2A5B' },
  medical: { label: 'Medical', Icon: Cross, colorHex: '#DC2626' },
};

function formatDurationRange(minMinutes: number, maxMinutes: number): string {
  const fmt = (m: number) => {
    if (m < 60) return `${m} min`;
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
  };
  return `${fmt(minMinutes)} – ${fmt(maxMinutes)}`;
}

export function FestivalGuideView({
  initialFestivalId,
  onBackToMap,
}: FestivalGuideViewProps) {
  const [festivalId, setFestivalId] = useState(
    initialFestivalId &&
      FESTIVAL_ROUTES.some((r) => r.id === initialFestivalId)
      ? initialFestivalId
      : FESTIVAL_ROUTES[0].id,
  );
  const route = useMemo(
    () =>
      FESTIVAL_ROUTES.find((r) => r.id === festivalId) ?? FESTIVAL_ROUTES[0],
    [festivalId],
  );

  const [currentCpIndex, setCurrentCpIndex] = useState(1);
  const [watchCpIndex, setWatchCpIndex] = useState(
    Math.min(3, route.checkpoints.length - 1),
  );
  const [crowd, setCrowd] = useState<CrowdState>('busy');
  const [heartbeat, setHeartbeat] = useState<HeartbeatState>('moving');
  const [lastPingMins, setLastPingMins] = useState(3);
  const [amenityFilter, setAmenityFilter] = useState<AmenityType | 'all'>('all');
  const [selectedAmenity, setSelectedAmenity] =
    useState<FestivalAmenity | null>(null);
  const [storyLang, setStoryLang] = useState<StoryLang>('en');
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [volunteerOpen, setVolunteerOpen] = useState(true);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const readyRef = useRef(false);
  const fallbackRef = useRef(false);

  useEffect(() => {
    setCurrentCpIndex(Math.min(1, route.checkpoints.length - 1));
    setWatchCpIndex(Math.min(3, route.checkpoints.length - 1));
    setSelectedAmenity(null);
  }, [route]);

  const visibleAmenities = useMemo(
    () =>
      amenityFilter === 'all'
        ? route.amenities
        : route.amenities.filter((a) => a.type === amenityFilter),
    [route, amenityFilter],
  );

  const currentCp =
    route.checkpoints[Math.min(currentCpIndex, route.checkpoints.length - 1)];
  const watchCp =
    route.checkpoints[Math.min(watchCpIndex, route.checkpoints.length - 1)];

  const etaSummary = useMemo(() => {
    if (heartbeat === 'stale_delay') {
      return {
        statusText: `Delayed · Last volunteer update ${lastPingMins}m ago`,
        badgeClass: 'bg-red-100 text-red-800',
        etaText: 'Uncertain while volunteer ping is >15m old',
      };
    }

    const remainingM =
      watchCp.distanceFromStartM - currentCp.distanceFromStartM;

    if (remainingM <= 0) {
      return {
        statusText:
          heartbeat === 'aarti_pause'
            ? 'Paused for Aarti · Live'
            : `Updated ${lastPingMins}m ago`,
        badgeClass: 'bg-[#0F7A6C]/12 text-[#0B6156]',
        etaText:
          remainingM === 0
            ? 'Procession head is at this checkpoint now.'
            : 'Already passed this checkpoint.',
      };
    }

    const speedMetersPerMin =
      crowd === 'calm' ? 15 : crowd === 'busy' ? 11 : 8;
    const baseMinutes = remainingM / speedMetersPerMin;
    const pauseExtra = heartbeat === 'aarti_pause' ? 20 : 0;
    const minMinutes = Math.max(5, Math.round(baseMinutes * 0.85 + pauseExtra));
    const maxMinutes = Math.max(
      minMinutes + 6,
      Math.round(baseMinutes * 1.35 + pauseExtra),
    );

    return {
      statusText:
        heartbeat === 'aarti_pause'
          ? `Paused for Aarti (+20m) · ${lastPingMins}m ago`
          : `Live · Pinged ${lastPingMins}m ago`,
      badgeClass:
        heartbeat === 'aarti_pause'
          ? 'bg-amber-100 text-amber-900'
          : 'bg-[#0F7A6C]/12 text-[#0B6156]',
      etaText: `Arriving in ${formatDurationRange(minMinutes, maxMinutes)} (${(remainingM / 1000).toFixed(1)} km ahead)`,
    };
  }, [watchCp, currentCp, crowd, heartbeat, lastPingMins]);

  const syncFestivalGeoJson = () => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;

    const lineSource = map.getSource('fest-route') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (lineSource) {
      lineSource.setData({
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: route.routeLine,
            },
          },
        ],
      });
    }

    const cpSource = map.getSource('fest-checkpoints') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (cpSource) {
      cpSource.setData({
        type: 'FeatureCollection',
        features: route.checkpoints.map((cp, idx) => ({
          type: 'Feature',
          properties: {
            id: cp.id,
            seqNo: String(cp.seqNo),
            state:
              idx < currentCpIndex
                ? 'passed'
                : idx === currentCpIndex
                  ? 'current'
                  : 'upcoming',
          },
          geometry: { type: 'Point', coordinates: cp.coordinates },
        })),
      });
    }

    const amSource = map.getSource('fest-amenities') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (amSource) {
      amSource.setData({
        type: 'FeatureCollection',
        features: visibleAmenities.map((am) => ({
          type: 'Feature',
          properties: {
            id: am.id,
            colorHex: AMENITY_META[am.type].colorHex,
          },
          geometry: { type: 'Point', coordinates: am.coordinates },
        })),
      });
    }
  };

  const latestSyncRef = useRef({ route, currentCpIndex, visibleAmenities });
  latestSyncRef.current = { route, currentCpIndex, visibleAmenities };

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: DEFAULT_STYLE_URL,
      center: route.checkpoints[0].coordinates,
      zoom: 13.6,
      minZoom: 11,
      maxBounds: NAGPUR_BOUNDS,
      attributionControl: false,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );
    mapRef.current = map;

    const installLayers = () => {
      if (map.getSource('fest-route')) {
        readyRef.current = true;
        syncFestivalGeoJson();
        return;
      }

      map.addSource('fest-route', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: latestSyncRef.current.route.routeLine,
              },
            },
          ],
        },
      });

      map.addLayer({
        id: 'fest-route-casing',
        type: 'line',
        source: 'fest-route',
        paint: { 'line-color': '#FFFFFF', 'line-width': 7 },
      });

      map.addLayer({
        id: 'fest-route-line',
        type: 'line',
        source: 'fest-route',
        paint: { 'line-color': '#D9561F', 'line-width': 4 },
      });

      map.addSource('fest-amenities', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'fest-amenity-dots',
        type: 'circle',
        source: 'fest-amenities',
        paint: {
          'circle-radius': 7.5,
          'circle-color': ['get', 'colorHex'],
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      map.addSource('fest-checkpoints', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'fest-cp-circles',
        type: 'circle',
        source: 'fest-checkpoints',
        paint: {
          'circle-radius': ['match', ['get', 'state'], 'current', 13, 9.5],
          'circle-color': [
            'match',
            ['get', 'state'],
            'passed',
            '#0F7A6C',
            'current',
            '#D9561F',
            '#2E2A5B',
          ],
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#FFFFFF',
        },
      });

      if (map.getStyle()?.glyphs) {
        map.addLayer({
          id: 'fest-cp-numbers',
          type: 'symbol',
          source: 'fest-checkpoints',
          layout: {
            'text-field': ['get', 'seqNo'],
            'text-font': ['Noto Sans Regular'],
            'text-size': 11,
          },
          paint: { 'text-color': '#FFFFFF' },
        });
      }

      readyRef.current = true;
      syncFestivalGeoJson();
    };

    const fitRouteBounds = () => {
      const coords = latestSyncRef.current.route.routeLine;
      if (coords.length > 1) {
        const bounds = coords.reduce(
          (b, c) => b.extend(c),
          new maplibregl.LngLatBounds(coords[0], coords[0]),
        );
        map.fitBounds(bounds, { padding: 42, duration: 300, maxZoom: 14.5 });
      }
    };

    map.on('style.load', () => {
      installLayers();
      fitRouteBounds();
    });
    map.on('load', installLayers);
    map.on('error', () => {
      if (!readyRef.current && !fallbackRef.current) {
        fallbackRef.current = true;
        map.setStyle(OSM_RASTER_FALLBACK);
      }
    });

    map.on('click', 'fest-amenity-dots', (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id !== 'string') return;
      const found = latestSyncRef.current.route.amenities.find(
        (a) => a.id === id,
      );
      if (found) setSelectedAmenity(found);
    });

    map.on('click', 'fest-cp-circles', (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id !== 'string') return;
      const idx = latestSyncRef.current.route.checkpoints.findIndex(
        (c) => c.id === id,
      );
      if (idx >= 0) setWatchCpIndex(idx);
    });

    return () => {
      readyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    syncFestivalGeoJson();
  }, [route, currentCpIndex, visibleAmenities]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    const coords = route.routeLine;
    if (coords.length > 1) {
      const bounds = coords.reduce(
        (b, c) => b.extend(c),
        new maplibregl.LngLatBounds(coords[0], coords[0]),
      );
      map.fitBounds(bounds, { padding: 42, duration: 400, maxZoom: 14.5 });
    }
  }, [festivalId]);

  const currentStory = route.story[storyLang];

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-slate-50/70">
      <header className="shrink-0 border-b border-slate-200/80 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToMap}
              className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#18172B] hover:bg-slate-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Map</span>
            </button>

            <div className="flex rounded-full bg-slate-100 p-0.5">
              {FESTIVAL_ROUTES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFestivalId(item.id)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    festivalId === item.id
                      ? 'bg-[#D9561F] text-white'
                      : 'text-slate-600 hover:text-[#18172B]'
                  }`}
                >
                  {item.id === 'shobha-yatra'
                    ? 'Ram Navami Shobha Yatra'
                    : 'Gudi Padwa Walk'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1 rounded-full bg-[#0F7A6C]/10 px-2.5 py-1 text-[11px] font-bold text-[#0B6156] sm:inline-flex">
              <WifiOff className="h-3.5 w-3.5" />
              Saved offline
            </span>
            <button
              type="button"
              onClick={() => setSosModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Call 112</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto grid max-w-4xl gap-4 lg:grid-cols-12">
          {/* Left / Main Route Map + Hero */}
          <div className="space-y-4 lg:col-span-7">
            <div className="relative h-36 overflow-hidden rounded-3xl shadow-xs">
              <SmartImage
                src={route.heroImageUrl}
                fallbackSrc={route.fallbackImageUrl}
                alt={route.name}
                className="h-full w-full"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute inset-x-4 bottom-3 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  {route.dateBadge}
                </span>
                <h1 className="text-base font-extrabold leading-snug">
                  {route.name}
                </h1>
                <p className="text-xs text-white/85">{route.areaSubtitle}</p>
              </div>
            </div>

            <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
              <div className="relative h-64 w-full sm:h-72">
                <div ref={mapContainerRef} className="h-full w-full" />
                <div className="pointer-events-none absolute left-3 top-3 flex gap-1.5">
                  <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#D9561F] shadow-sm">
                    Head at Checkpoint {currentCp.seqNo}
                  </span>
                  <span className="rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#18172B] shadow-sm">
                    {(route.totalDistanceM / 1000).toFixed(1)} km loop
                  </span>
                </div>
              </div>

              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-slate-100 px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => setAmenityFilter('all')}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                    amenityFilter === 'all'
                      ? 'bg-[#18172B] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  All facilities
                </button>
                {(Object.keys(AMENITY_META) as AmenityType[]).map((type) => {
                  const meta = AMENITY_META[type];
                  const { Icon } = meta;
                  const active = amenityFilter === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setAmenityFilter(type)}
                      className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        active
                          ? 'text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                      style={
                        active ? { backgroundColor: meta.colorHex } : undefined
                      }
                    >
                      <Icon className="h-3 w-3" />
                      <span>{meta.label}</span>
                    </button>
                  );
                })}
              </div>

              {selectedAmenity ? (
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#18172B]">
                      {selectedAmenity.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {selectedAmenity.note}
                    </p>
                  </div>
                  <a
                    href={buildGoogleMapsDirectionsUrl(
                      selectedAmenity.coordinates,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2E2A5B] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    <span>Directions</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              ) : (
                <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-slate-100 px-3.5 py-2.5">
                  {visibleAmenities.map((am) => {
                    const meta = AMENITY_META[am.type];
                    const { Icon } = meta;
                    return (
                      <button
                        key={am.id}
                        type="button"
                        onClick={() => {
                          setSelectedAmenity(am);
                          mapRef.current?.easeTo({
                            center: am.coordinates,
                            zoom: 15,
                          });
                        }}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-[#18172B] hover:bg-slate-50"
                      >
                        <Icon
                          className="h-3.5 w-3.5"
                          style={{ color: meta.colorHex }}
                        />
                        <span>{am.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Right Column: Live ETA + Volunteer Controls + Trilingual Story */}
          <div className="space-y-4 lg:col-span-5">
            <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#18172B]">
                  <Clock className="h-4 w-4 text-[#D9561F]" />
                  <span>When should I leave?</span>
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${etaSummary.badgeClass}`}
                >
                  {etaSummary.statusText}
                </span>
              </div>

              <div className="mt-3 rounded-2xl bg-slate-50 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Current Location
                </p>
                <p className="text-sm font-extrabold text-[#18172B]">
                  CP {currentCp.seqNo}: {currentCp.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {currentCp.landmarkHint} · Crowd:{' '}
                  <span className="font-bold uppercase text-[#B33A62]">
                    {crowd}
                  </span>
                </p>
              </div>

              <div className="mt-3">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Your watching spot
                </label>
                <select
                  value={watchCpIndex}
                  onChange={(e) => setWatchCpIndex(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#18172B]"
                >
                  {route.checkpoints.map((cp, idx) => (
                    <option key={cp.id} value={idx}>
                      CP {cp.seqNo}: {cp.name} (
                      {(cp.distanceFromStartM / 1000).toFixed(1)} km)
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-3 rounded-2xl bg-[#0F7A6C]/10 p-3 text-xs font-bold text-[#0B6156]">
                {etaSummary.etaText}
              </div>

              {/* Collapsible Interactive Volunteer Ping Bar */}
              <div className="mt-3 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setVolunteerOpen((v) => !v)}
                  className="flex w-full items-center justify-between text-xs font-bold text-[#D9561F]"
                >
                  <span className="flex items-center gap-1.5">
                    <Radio className="h-3.5 w-3.5" />
                    <span>Volunteer Live Controls</span>
                  </span>
                  {volunteerOpen ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </button>

                {volunteerOpen && (
                  <div className="mt-2.5 space-y-2 rounded-2xl bg-slate-50 p-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentCpIndex((prev) =>
                            prev + 1 < route.checkpoints.length ? prev + 1 : 0,
                          );
                          setHeartbeat('moving');
                          setLastPingMins(0);
                        }}
                        className="rounded-full bg-[#D9561F] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#c24a18]"
                      >
                        Next Checkpoint
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setHeartbeat((h) =>
                            h === 'aarti_pause' ? 'moving' : 'aarti_pause',
                          );
                          setLastPingMins(1);
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          heartbeat === 'aarti_pause'
                            ? 'bg-amber-500 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {heartbeat === 'aarti_pause'
                          ? 'Resume Moving'
                          : 'Aarti Pause'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setHeartbeat((h) =>
                            h === 'stale_delay' ? 'moving' : 'stale_delay',
                          );
                          setLastPingMins((m) => (m >= 15 ? 2 : 18));
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          heartbeat === 'stale_delay'
                            ? 'bg-red-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {heartbeat === 'stale_delay'
                          ? 'Clear Delay'
                          : '15m+ Delay'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Crowd:
                      </span>
                      {(['calm', 'busy', 'packed'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setCrowd(level)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                            crowd === level
                              ? 'bg-[#2E2A5B] text-white'
                              : 'bg-white text-slate-600 ring-1 ring-slate-200'
                          }`}
                        >
                          {level}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Trilingual Story */}
            <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-xs font-bold text-[#18172B]">
                  <Languages className="h-4 w-4 text-[#0F7A6C]" />
                  <span>Festival Story</span>
                </h2>
                <div className="flex rounded-full bg-slate-100 p-0.5">
                  {(
                    [
                      { id: 'en', label: 'EN' },
                      { id: 'mr', label: 'मराठी' },
                      { id: 'hi', label: 'हिन्दी' },
                    ] as const
                  ).map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => setStoryLang(lang.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        storyLang === lang.id
                          ? 'bg-[#2E2A5B] text-white'
                          : 'text-slate-600'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="mt-3 text-sm font-extrabold text-[#18172B]">
                {currentStory.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {currentStory.history}
              </p>
              <div className="mt-3 rounded-2xl bg-[#2E2A5B]/6 p-3 text-xs leading-relaxed text-[#2E2A5B]">
                <span className="inline-flex items-center gap-1 font-bold">
                  <Sparkles className="h-3.5 w-3.5 text-[#D9561F]" />
                  Local tip:
                </span>{' '}
                {currentStory.etiquetteTip}
              </div>
            </section>
          </div>
        </div>
      </div>

      {sosModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
            <div className="flex items-center gap-2 text-red-700">
              <ShieldAlert className="h-5 w-5" />
              <h3 className="text-sm font-extrabold">
                Emergency Safe Corridor
              </h3>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Saved offline so your nearest exit lane and emergency dial stay
              reachable even in heavy crowd signal drops.
            </p>
            <div className="mt-3 rounded-2xl bg-slate-50 p-3 text-xs">
              <p className="font-bold text-[#18172B]">
                <MapPin className="mr-1 inline h-3.5 w-3.5 text-[#0F7A6C]" />
                Nearest Exit:{' '}
                {route.amenities.find((a) => a.type === 'exit')?.name ??
                  'Main Road Dispersal Lane'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Procession Head: CP {currentCp.seqNo} ({currentCp.name})
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <a
                href="tel:112"
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white"
              >
                <Navigation className="h-3.5 w-3.5" />
                <span>Dial 112</span>
              </a>
              <button
                type="button"
                onClick={() => setSosModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
