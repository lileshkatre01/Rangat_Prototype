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
  Camera,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Radio,
  Upload,
  Users,
  Utensils,
} from 'lucide-react';
import { NAGPUR_ANCHORS, NAGPUR_BOUNDS } from '../data/nagpurSeed';
import type { CommunityBroadcast, CommunityRadiusM, LngLat } from '../types/rangat';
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
import { SmartImage } from './SmartImage';

interface CommunityTabProps {
  broadcasts: CommunityBroadcast[];
  anchorId: string;
  anchorCoordinates: LngLat;
  anchorLabel: string;
  onSelectAnchor: (anchorId: string) => void;
  onPublishBroadcast: (broadcast: CommunityBroadcast) => void;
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

const RADIUS_CHOICES: { value: CommunityRadiusM; label: string; estUsers: number }[] =
  [
    { value: 500, label: '500 m', estUsers: 48 },
    { value: 1000, label: '1 km', estUsers: 95 },
    { value: 2000, label: '2 km', estUsers: 185 },
    { value: 5000, label: '5 km', estUsers: 410 },
  ];

const SAMPLE_MAHA_PHOTO =
  'https://commons.wikimedia.org/wiki/Special:FilePath/Veg_Pulao_(Indian_fried_rice).jpg?width=800';

export function CommunityTab({
  broadcasts,
  anchorId,
  anchorCoordinates,
  anchorLabel,
  onSelectAnchor,
  onPublishBroadcast,
  onViewOnMap,
}: CommunityTabProps) {
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer form state
  const [title, setTitle] = useState('');
  const [organizerName, setOrganizerName] = useState('Seva Mandal Volunteer');
  const [areaName, setAreaName] = useState('Mahal · Central Ave');
  const [menuNote, setMenuNote] = useState(
    'Menu: Veg fried rice, hot spiced curry, sweet boondi & chilled water.',
  );
  const [timingLabel, setTimingLabel] = useState('Serving Now · Till 4:00 PM');
  const [notifyRadiusM, setNotifyRadiusM] = useState<CommunityRadiusM>(2000);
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
      const { pinCoords: coords, notifyRadiusM: rad } = latestComposerRef.current;
      source.setData(buildRadiusCircleGeoJSON(coords, rad / 1000));
    }
  };

  useEffect(() => {
    if (!composerOpen) return;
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
  }, [composerOpen]);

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
    const radiusChoice =
      RADIUS_CHOICES.find((r) => r.value === notifyRadiusM) ?? RADIUS_CHOICES[2];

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
      notifiedCount: radiusChoice.estUsers,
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
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50/70">
      {/* Header */}
      <header className="shrink-0 border-b border-slate-200/80 bg-white px-4 pb-3.5 pt-4">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-[#18172B]">
                Community &amp; Mahaprasad Alerts
              </h1>
              <p className="text-xs text-slate-500">
                Live Bhandara menus, prasad spots &amp; hyperlocal radius
                notifications
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#D9561F] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#c24a18]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{composerOpen ? 'Close Form' : 'Post Mahaprasad'}</span>
            </button>
          </div>

          {/* Interactive Location Distance Tester */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500">
              Test alert radius at:
            </span>
            {NAGPUR_ANCHORS.map((anchor) => {
              const active = anchorId === anchor.id;
              return (
                <button
                  key={anchor.id}
                  type="button"
                  onClick={() => onSelectAnchor(anchor.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? 'bg-[#2E2A5B] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {anchor.label.split(' / ')[0]}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto max-w-4xl space-y-4">
          {/* Live Radius Notification Preview */}
          {triggeredAlerts.length > 0 ? (
            <section className="rounded-3xl border border-[#D9561F]/30 bg-gradient-to-r from-[#FFF5F0] to-white p-4 shadow-xs">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#D9561F] text-white">
                  <BellRing className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-[#B24112]">
                      Nearby Notification Triggered ({triggeredAlerts.length}{' '}
                      inside radius of {anchorLabel})
                    </span>
                    <span className="rounded-full bg-[#0F7A6C]/12 px-2 py-0.5 text-[10px] font-bold text-[#0B6156]">
                      Push Preview
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#18172B]">
                    {triggeredAlerts[0].item.title} ·{' '}
                    {formatDistance(triggeredAlerts[0].distanceM)} away
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {triggeredAlerts[0].item.menuNote}
                  </p>
                  <div className="mt-2.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onViewOnMap(triggeredAlerts[0].item.spotId)}
                      className="rounded-full bg-[#2E2A5B] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      Open on Map
                    </button>
                    <a
                      href={buildGoogleMapsDirectionsUrl(
                        triggeredAlerts[0].item.coordinates,
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold text-[#18172B]"
                    >
                      <span>Directions</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              </div>
            </section>
          ) : (
            <section className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
              <span>
                No active Bhandara alerts cover <strong>{anchorLabel}</strong>{' '}
                within their chosen radius. Switch location above to{' '}
                <strong>Mahal</strong> or <strong>Sitabuldi</strong> to see the
                radius notification trigger.
              </span>
            </section>
          )}

          {/* Post Mahaprasad & Set Radius Form */}
          {composerOpen && (
            <form
              onSubmit={handleSubmit}
              className="grid gap-4 rounded-3xl border border-[#D9561F]/25 bg-white p-4 shadow-md sm:grid-cols-2 sm:p-5"
            >
              <div className="space-y-3">
                <h2 className="flex items-center gap-1.5 text-sm font-extrabold text-[#18172B]">
                  <Utensils className="h-4 w-4 text-[#D9561F]" />
                  <span>Broadcast Mahaprasad Bhandara</span>
                </h2>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Event / Temple Name
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Hanuman Mandir Mahaprasad Bhandara"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium focus:border-[#2E2A5B] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Locality
                    </label>
                    <input
                      type="text"
                      value={areaName}
                      onChange={(e) => setAreaName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500">
                      Organizer / Samiti
                    </label>
                    <input
                      type="text"
                      value={organizerName}
                      onChange={(e) => setOrganizerName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Menu / Food Note
                  </label>
                  <textarea
                    rows={2}
                    value={menuNote}
                    onChange={(e) => setMenuNote(e.target.value)}
                    placeholder="Menu: Fried rice, curry, boondi & drinking water…"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Serving Photo (with camera/gallery EXIF strip)
                  </label>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2E2A5B] px-3 py-1.5 text-xs font-bold text-white">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Meal Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setProcessedPhoto(null)}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#D9561F]" />
                      <span>Sample Fried Rice Photo</span>
                    </button>
                  </div>
                  {photoError && (
                    <p className="mt-1 text-[11px] font-semibold text-[#B33A62]">
                      {photoError}
                    </p>
                  )}
                  {processedPhoto && (
                    <p className="mt-1 text-[11px] font-semibold text-[#0B6156]">
                      Ready ({formatBytesCompact(processedPhoto.fullBytes)} · EXIF
                      removed)
                    </p>
                  )}
                </div>

                <input
                  type="text"
                  value={timingLabel}
                  onChange={(e) => setTimingLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
              </div>

              {/* Right Half: Pin + Notification Radius Selector */}
              <div className="flex flex-col space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#18172B]">
                    <Radio className="h-3.5 w-3.5 text-[#D9561F]" />
                    <span>Tap Map &amp; Set Notification Radius</span>
                  </label>
                  <span className="font-mono text-[10px] text-slate-500">
                    {pinCoords[1].toFixed(3)}, {pinCoords[0].toFixed(3)}
                  </span>
                </div>

                <div className="h-44 overflow-hidden rounded-2xl border border-slate-200">
                  <div ref={mapContainerRef} className="h-full w-full" />
                </div>

                <div>
                  <span className="block text-[11px] font-semibold text-slate-500">
                    Notify users within:
                  </span>
                  <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                    {RADIUS_CHOICES.map((opt) => {
                      const active = notifyRadiusM === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setNotifyRadiusM(opt.value)}
                          className={`rounded-xl py-2 text-xs font-bold transition ${
                            active
                              ? 'bg-[#D9561F] text-white shadow-xs'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[11px] font-medium text-[#0B6156]">
                    Alerts ~
                    {
                      (
                        RADIUS_CHOICES.find((r) => r.value === notifyRadiusM) ??
                        RADIUS_CHOICES[2]
                      ).estUsers
                    }{' '}
                    nearby Nagpur users inside{' '}
                    {notifyRadiusM >= 1000
                      ? `${notifyRadiusM / 1000} km`
                      : `${notifyRadiusM} m`}
                    .
                  </p>
                </div>

                <button
                  type="submit"
                  className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#D9561F] py-3 text-xs font-bold text-white shadow-xs hover:bg-[#c24a18]"
                >
                  <BellRing className="h-4 w-4" />
                  <span>Post Card &amp; Notify Nearby</span>
                </button>
              </div>
            </form>
          )}

          {/* Small Mahaprasad & Community Cards Grid */}
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {enriched.map(({ item, distanceM, insideRadius }) => {
              const radiusLabel =
                item.notifyRadiusM >= 1000
                  ? `${item.notifyRadiusM / 1000} km`
                  : `${item.notifyRadiusM} m`;

              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:shadow-md"
                >
                  <div className="relative h-32 w-full">
                    <SmartImage
                      src={item.imageUrl}
                      fallbackSrc={item.fallbackImageUrl}
                      alt={item.title}
                      className="h-full w-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/20" />
                    <span
                      className={`absolute left-2.5 top-2.5 rounded-full px-2 py-0.5 text-[10px] font-bold text-white ${
                        item.servingStatus === 'serving'
                          ? 'bg-[#0F7A6C]'
                          : 'bg-amber-600'
                      }`}
                    >
                      {item.timingLabel}
                    </span>
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-white/92 px-2 py-0.5 text-[10px] font-extrabold text-[#B24112]">
                      {radiusLabel} radius
                    </span>
                    <p className="absolute bottom-2 left-2.5 right-2.5 truncate text-xs font-extrabold text-white">
                      {item.title}
                    </p>
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="flex items-center gap-1 truncate text-slate-600">
                        <MapPin className="h-3 w-3 shrink-0 text-[#D9561F]" />
                        {item.areaName}
                      </span>
                      <span
                        className={`shrink-0 font-bold ${
                          insideRadius ? 'text-[#D9561F]' : 'text-slate-500'
                        }`}
                      >
                        {formatDistance(distanceM)}
                      </span>
                    </div>

                    <p className="mt-2 rounded-xl bg-slate-50 p-2.5 text-xs leading-relaxed text-[#18172B]">
                      {item.menuNote}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between text-[10px] font-medium text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3 w-3 text-[#2E2A5B]" />
                        {item.notifiedCount} alerted
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#0F7A6C]" />
                        {formatFreshness(item.minutesAgo)}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() => onViewOnMap(item.spotId)}
                        className="rounded-xl bg-[#2E2A5B] py-1.5 text-[11px] font-bold text-white hover:bg-[#232049]"
                      >
                        Show on Map
                      </button>
                      <a
                        href={buildGoogleMapsDirectionsUrl(item.coordinates)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 py-1.5 text-[11px] font-bold text-[#18172B] hover:bg-slate-50"
                      >
                        <span>Directions</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
