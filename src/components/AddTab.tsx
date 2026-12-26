import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import maplibregl from 'maplibre-gl';
import {
  Camera,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  NAGPUR_ANCHORS,
  NAGPUR_BOUNDS,
  NAGPUR_CENTER,
} from '../data/nagpurSeed';
import type {
  Category,
  CrowdLevel,
  DiscoveryItem,
  LngLat,
  MomentItem,
  TimeLens,
  VibeMood,
  WaitTag,
} from '../types/rangat';
import {
  buildMomentBackdropSvg,
  formatBytesCompact,
  processMomentImage,
  type ProcessedPhotoResult,
} from '../utils/imageStrip';
import { ALL_CATEGORIES, CATEGORY_META } from './CategoryMeta';

interface AddTabProps {
  spots: DiscoveryItem[];
  onPublishMoment: (moment: MomentItem) => void;
  onPublishSpot: (spot: DiscoveryItem) => void;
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

export function AddTab({ spots, onPublishMoment, onPublishSpot }: AddTabProps) {
  const [mode, setMode] = useState<'moment' | 'pin'>('moment');

  const [spotId, setSpotId] = useState<string>(
    spots[0]?.id ?? 'ngp-futala-chaupati',
  );
  const [momentCategory, setMomentCategory] = useState<Category>('food');
  const [caption, setCaption] = useState('');
  const [crowd, setCrowd] = useState<CrowdLevel>('Lively');
  const [vibe, setVibe] = useState<VibeMood>('Student Crowd');
  const [wait, setWait] = useState<WaitTag>('No Wait');
  const [processedPhoto, setProcessedPhoto] =
    useState<ProcessedPhotoResult | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  const [pinCoords, setPinCoords] = useState<LngLat>(NAGPUR_CENTER);
  const [pinTitle, setPinTitle] = useState('');
  const [pinArea, setPinArea] = useState('Sitabuldi');
  const [pinCategory, setPinCategory] = useState<Category>('event');
  const [pinPrice, setPinPrice] = useState('0');
  const [pinTimeLabel, setPinTimeLabel] = useState('Tonight · 7:00 PM – 9:00 PM');
  const [pinTimeBucket, setPinTimeBucket] = useState<TimeLens>('now');
  const [pinDesc, setPinDesc] = useState('');

  const pickerMapContainerRef = useRef<HTMLDivElement | null>(null);
  const pickerMapRef = useRef<maplibregl.Map | null>(null);
  const pickerMarkerRef = useRef<maplibregl.Marker | null>(null);

  useEffect(() => {
    if (mode !== 'pin') return;
    const container = pickerMapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: DEFAULT_STYLE_URL,
      center: pinCoords,
      zoom: 12.8,
      minZoom: 10,
      maxBounds: NAGPUR_BOUNDS,
      attributionControl: false,
    });
    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    let fallbackUsed = false;
    map.on('error', () => {
      if (!fallbackUsed) {
        fallbackUsed = true;
        map.setStyle(OSM_RASTER_FALLBACK);
      }
    });

    const marker = new maplibregl.Marker({ color: '#D9561F' })
      .setLngLat(pinCoords)
      .addTo(map);

    map.on('click', (e) => {
      const next: LngLat = [
        Number(e.lngLat.lng.toFixed(5)),
        Number(e.lngLat.lat.toFixed(5)),
      ];
      setPinCoords(next);
      marker.setLngLat(next);
    });

    pickerMapRef.current = map;
    pickerMarkerRef.current = marker;

    return () => {
      marker.remove();
      map.remove();
      pickerMapRef.current = null;
      pickerMarkerRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    pickerMarkerRef.current?.setLngLat(pinCoords);
  }, [pinCoords]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setProcessingPhoto(true);
    try {
      const result = await processMomentImage(file);
      setProcessedPhoto(result);
    } catch {
      setPhotoError('Please choose a valid JPG or PNG image.');
    } finally {
      setProcessingPhoto(false);
    }
  };

  const selectedSpot = spots.find((s) => s.id === spotId) ?? spots[0];

  const handleMomentSubmit = (e: FormEvent) => {
    e.preventDefault();
    const meta = CATEGORY_META[momentCategory];
    const cleanCaption =
      caption.trim() ||
      `Live check-in at ${selectedSpot?.title ?? 'Nagpur'} — great energy here right now!`;

    const fallbackSvg = buildMomentBackdropSvg(
      selectedSpot?.title ?? 'Nagpur Moment',
      `${selectedSpot?.areaName ?? 'Nagpur'} · Check-in`,
      meta.colorHex,
      '#2E2A5B',
      'NGP',
    );

    const imageDataUrl =
      processedPhoto?.fullDataUrl ?? selectedSpot?.imageUrl ?? fallbackSvg;

    const thumbMeta = processedPhoto
      ? `${processedPhoto.width}px · ${formatBytesCompact(processedPhoto.fullBytes)} · EXIF stripped`
      : 'Spot Photo';

    const newMoment: MomentItem = {
      id: `mom-${Date.now()}`,
      userName: 'Aarav Kulkarni',
      userBadge: 'You',
      placeId: selectedSpot?.id,
      placeTitle: selectedSpot?.title ?? 'Nagpur Spot',
      areaName: selectedSpot?.areaName ?? 'Nagpur',
      category: momentCategory,
      caption: cleanCaption.slice(0, 140),
      imageDataUrl,
      fallbackImageUrl: fallbackSvg,
      thumbMeta,
      crowd,
      vibe,
      wait,
      minutesAgo: 0,
      expiresInHours: 24,
      cheersCount: 1,
      isOwnMemory: true,
      moderationStatus: 'approved',
      isSampleData: true,
    };

    onPublishMoment(newMoment);
  };

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!pinTitle.trim()) return;
    const numericPrice = Math.max(0, Number.parseInt(pinPrice || '0', 10) || 0);
    const meta = CATEGORY_META[pinCategory];

    const newSpot: DiscoveryItem = {
      id: `custom-${Date.now()}`,
      kind: 'event',
      title: pinTitle.trim(),
      areaName: pinArea.trim() || 'Nagpur',
      category: pinCategory,
      coordinates: pinCoords,
      timeBuckets: [pinTimeBucket, 'today'],
      startsLabel: pinTimeLabel.trim() || 'Today',
      priceInr: numericPrice,
      description:
        pinDesc.trim() || 'Local community gathering listed on Rangat Nagpur.',
      addressHint: `${pinArea.trim() || 'Nagpur'} (${pinCoords[1].toFixed(4)}, ${pinCoords[0].toFixed(4)})`,
      fallbackImageUrl: buildMomentBackdropSvg(
        pinTitle.trim(),
        pinArea.trim() || 'Nagpur',
        meta.colorHex,
        '#2E2A5B',
        'NGP',
      ),
      freshnessMinutesAgo: 0,
      activeCount: 1,
      crowd: 'Lively',
      vibe: 'Student Crowd',
      wait: numericPrice === 0 ? 'Free Entry' : 'Ticketed',
      checkinRadiusM: 150,
      verified: true,
      isSampleData: true,
    };

    onPublishSpot(newSpot);
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-slate-50/70">
      <header className="shrink-0 border-b border-slate-200/80 bg-white px-4 pb-3.5 pt-4">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-lg font-extrabold tracking-tight text-[#18172B]">
            Contribute to Nagpur
          </h1>
          <p className="text-xs text-slate-500">
            Share what’s happening right now or list a local community event
          </p>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('moment')}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'moment'
                  ? 'bg-white text-[#18172B] shadow-xs'
                  : 'text-slate-600 hover:text-[#18172B]'
              }`}
            >
              Share a Moment
            </button>
            <button
              type="button"
              onClick={() => setMode('pin')}
              className={`rounded-lg py-2 text-xs font-bold transition ${
                mode === 'pin'
                  ? 'bg-white text-[#D9561F] shadow-xs'
                  : 'text-slate-600 hover:text-[#18172B]'
              }`}
            >
              List an Event Pin
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
        <div className="mx-auto max-w-2xl">
          {mode === 'moment' ? (
            <form
              onSubmit={handleMomentSubmit}
              className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div>
                <label className="block text-xs font-bold text-[#18172B]">
                  Where are you checking in?
                </label>
                <select
                  value={spotId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSpotId(nextId);
                    const found = spots.find((s) => s.id === nextId);
                    if (found) setMomentCategory(found.category);
                  }}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#18172B] focus:border-[#2E2A5B] focus:bg-white focus:outline-none"
                >
                  {spots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title} ({s.areaName})
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-[#0B6156]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Location verified within 150m · Friends see personal tag 1h
                  later
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#18172B]">
                  Add a photo
                </label>
                <div className="mt-1.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2E2A5B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#232049]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setProcessedPhoto(null)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Camera className="h-3.5 w-3.5 text-[#D9561F]" />
                      <span>Use Place Photo</span>
                    </button>
                  </div>

                  {processingPhoto && (
                    <p className="mt-2.5 text-xs font-medium text-slate-600">
                      Optimizing image &amp; stripping camera GPS metadata…
                    </p>
                  )}

                  {photoError && (
                    <p className="mt-2.5 text-xs font-semibold text-[#B33A62]">
                      {photoError}
                    </p>
                  )}

                  {processedPhoto && (
                    <div className="mt-3 space-y-2">
                      <img
                        src={processedPhoto.fullDataUrl}
                        alt="Processed upload preview"
                        className="h-44 w-full rounded-xl object-cover"
                      />
                      <div className="flex items-center gap-1.5 rounded-lg bg-[#0F7A6C]/10 px-3 py-1.5 text-[11px] font-semibold text-[#0B6156]">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          Compressed {formatBytesCompact(processedPhoto.originalBytes)}{' '}
                          to {formatBytesCompact(processedPhoto.fullBytes)} ·
                          Location EXIF removed
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Crowd
                  </label>
                  <select
                    value={crowd}
                    onChange={(e) => setCrowd(e.target.value as CrowdLevel)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="Quiet">Quiet</option>
                    <option value="Lively">Lively</option>
                    <option value="Packed">Packed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Vibe
                  </label>
                  <select
                    value={vibe}
                    onChange={(e) => setVibe(e.target.value as VibeMood)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="Chill">Chill</option>
                    <option value="Energetic">Energetic</option>
                    <option value="Student Crowd">Student Crowd</option>
                    <option value="Family-Friendly">Family-Friendly</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Entry
                  </label>
                  <select
                    value={wait}
                    onChange={(e) => setWait(e.target.value as WaitTag)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold"
                  >
                    <option value="Free Entry">Free Entry</option>
                    <option value="No Wait">No Wait</option>
                    <option value="15m Queue">15m Queue</option>
                    <option value="Ticketed">Ticketed</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#18172B]">
                    How is it right now?
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">
                    {caption.length}/140
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={140}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Quick note for friends deciding whether to head over…"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-[#18172B] focus:border-[#2E2A5B] focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2E2A5B] py-3 text-xs font-bold text-white transition hover:bg-[#232049]"
              >
                <Sparkles className="h-4 w-4 text-[#D9561F]" />
                <span>Publish 24h Moment</span>
              </button>
            </form>
          ) : (
            <form
              onSubmit={handlePinSubmit}
              className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#18172B]">
                    Tap Nagpur map to drop your event pin
                  </label>
                  <span className="font-mono text-[11px] font-semibold text-[#0B6156]">
                    {pinCoords[1].toFixed(4)}, {pinCoords[0].toFixed(4)}
                  </span>
                </div>

                <div className="mt-2 h-52 overflow-hidden rounded-2xl border border-slate-200">
                  <div ref={pickerMapContainerRef} className="h-full w-full" />
                </div>

                <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                  {NAGPUR_ANCHORS.map((anchor) => (
                    <button
                      key={anchor.id}
                      type="button"
                      onClick={() => {
                        setPinCoords(anchor.coordinates);
                        setPinArea(
                          anchor.label.split(' / ')[0] ?? anchor.label,
                        );
                        pickerMapRef.current?.easeTo({
                          center: anchor.coordinates,
                          zoom: 13.6,
                        });
                      }}
                      className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-[#18172B] hover:bg-slate-200"
                    >
                      {anchor.label.split(' / ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#18172B]">
                  Event or Pop-up Title *
                </label>
                <input
                  type="text"
                  required
                  value={pinTitle}
                  onChange={(e) => setPinTitle(e.target.value)}
                  placeholder="e.g., VNIT Street Photography Walk"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium focus:border-[#2E2A5B] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Locality
                  </label>
                  <input
                    type="text"
                    value={pinArea}
                    onChange={(e) => setPinArea(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Category
                  </label>
                  <select
                    value={pinCategory}
                    onChange={(e) => setPinCategory(e.target.value as Category)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    When
                  </label>
                  <select
                    value={pinTimeBucket}
                    onChange={(e) =>
                      setPinTimeBucket(e.target.value as TimeLens)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="now">Right Now</option>
                    <option value="today">Today</option>
                    <option value="weekend">This Weekend</option>
                    <option value="festival">Festival</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Entry Price (₹, 0 = Free)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pinPrice}
                    onChange={(e) => setPinPrice(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <input
                  type="text"
                  value={pinTimeLabel}
                  onChange={(e) => setPinTimeLabel(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  value={pinDesc}
                  onChange={(e) => setPinDesc(e.target.value)}
                  placeholder="Short description or meetup instructions…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#D9561F] py-3 text-xs font-bold text-white transition hover:bg-[#c24a18]"
              >
                <MapPin className="h-4 w-4" />
                <span>Publish Pin to Nagpur Map</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
