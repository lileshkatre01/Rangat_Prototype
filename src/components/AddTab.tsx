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
  ChevronDown,
  ChevronUp,
  MapPin,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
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

const QUICK_MOMENT_PRESETS = [
  '🏃 Morning 5K done! Feel great.',
  '🔥 Lively crowd & zero wait now',
  '🍲 Hot tarri poha & chai served fresh',
  '🌅 Golden hour lakeside breeze',
];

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
  const [detailsOpen, setDetailsOpen] = useState(false);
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
    <div className="flex flex-1 flex-col overflow-hidden bg-muted/40">
      <Tabs
        value={mode}
        onValueChange={(val) => {
          if (val === 'moment' || val === 'pin') setMode(val);
        }}
        className="flex flex-1 flex-col gap-0 overflow-hidden"
      >
        <header className="shrink-0 border-b border-border bg-background px-4 pb-3.5 pt-4">
          <div className="mx-auto max-w-2xl">
            <h1 className="text-lg font-semibold tracking-tight text-foreground">
              Contribute to Nagpur
            </h1>
            <p className="text-xs text-muted-foreground">
              Share what’s happening right now or list a local community event
            </p>

            <TabsList className="mt-3 grid h-9 w-full grid-cols-2 rounded-lg p-1">
              <TabsTrigger value="moment" className="rounded-md text-xs font-medium">
                Share a Moment
              </TabsTrigger>
              <TabsTrigger value="pin" className="rounded-md text-xs font-medium">
                List an Event Pin
              </TabsTrigger>
            </TabsList>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5">
          <div className="mx-auto max-w-2xl">
            <TabsContent value="moment">
              <Card className="rounded-xl py-0 shadow-xs">
                <CardContent className="p-5">
                  <form onSubmit={handleMomentSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">
                        Where are you checking in?
                      </Label>
                      <Select
                        value={spotId}
                        onValueChange={(val) => {
                          if (!val) return;
                          setSpotId(val);
                          const found = spots.find((s) => s.id === val);
                          if (found) setMomentCategory(found.category);
                        }}
                      >
                        <SelectTrigger className="h-9 w-full rounded-lg text-xs font-medium">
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
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-[#0B6156]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Location verified within 150m · Friends see personal tag
                        1h later
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Add a photo</Label>
                      <div className="rounded-xl border border-dashed border-border bg-muted/25 p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            nativeButton={false}
                            size="sm"
                            className="h-8 rounded-lg px-3.5 text-xs font-medium"
                            render={<label className="cursor-pointer" />}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            <span>Upload Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleFileChange}
                              className="hidden"
                            />
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setProcessedPhoto(null)}
                            className="h-8 rounded-lg px-3.5 text-xs font-medium"
                          >
                            <Camera className="h-3.5 w-3.5 text-[#D9561F]" />
                            <span>Use Place Photo</span>
                          </Button>
                        </div>

                        {processingPhoto && (
                          <p className="mt-2.5 text-xs font-medium text-muted-foreground">
                            Optimizing image &amp; stripping camera GPS
                            metadata…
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
                            <Alert className="border-[#0F7A6C]/25 bg-[#0F7A6C]/8 text-[#0B6156]">
                              <ShieldCheck className="h-4 w-4" />
                              <AlertDescription className="text-[11px] font-semibold text-[#0B6156]">
                                Compressed{' '}
                                {formatBytesCompact(
                                  processedPhoto.originalBytes,
                                )}{' '}
                                to{' '}
                                {formatBytesCompact(processedPhoto.fullBytes)} ·
                                Location EXIF removed
                              </AlertDescription>
                            </Alert>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() => setDetailsOpen((v) => !v)}
                        className="flex w-full items-center justify-between rounded-xl border border-border bg-muted/40 px-3 py-2 text-left text-[11px] font-semibold text-foreground transition hover:bg-muted/70"
                      >
                        <span className="truncate">
                          Mood &amp; Entry:{' '}
                          <span className="font-medium text-muted-foreground">
                            {crowd} · {vibe} · {wait}
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[#0F7A6C]">
                          <span>{detailsOpen ? 'Hide' : 'Edit'}</span>
                          {detailsOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </button>

                      {detailsOpen && (
                        <div className="grid grid-cols-3 gap-2.5">
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-muted-foreground">
                              Crowd
                            </Label>
                            <Select
                              value={crowd}
                              onValueChange={(v) => v && setCrowd(v as CrowdLevel)}
                            >
                              <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                                <SelectValue>{crowd}</SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Quiet" className="text-xs">
                                  Quiet
                                </SelectItem>
                                <SelectItem value="Lively" className="text-xs">
                                  Lively
                                </SelectItem>
                                <SelectItem value="Packed" className="text-xs">
                                  Packed
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-muted-foreground">
                              Vibe
                            </Label>
                            <Select
                              value={vibe}
                              onValueChange={(v) => v && setVibe(v as VibeMood)}
                            >
                              <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                                <SelectValue>{vibe}</SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Chill" className="text-xs">
                                  Chill
                                </SelectItem>
                                <SelectItem value="Energetic" className="text-xs">
                                  Energetic
                                </SelectItem>
                                <SelectItem
                                  value="Student Crowd"
                                  className="text-xs"
                                >
                                  Student Crowd
                                </SelectItem>
                                <SelectItem
                                  value="Family-Friendly"
                                  className="text-xs"
                                >
                                  Family-Friendly
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-1">
                            <Label className="text-[11px] font-semibold text-muted-foreground">
                              Entry
                            </Label>
                            <Select
                              value={wait}
                              onValueChange={(v) => v && setWait(v as WaitTag)}
                            >
                              <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                                <SelectValue>{wait}</SelectValue>
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Free Entry" className="text-xs">
                                  Free Entry
                                </SelectItem>
                                <SelectItem value="No Wait" className="text-xs">
                                  No Wait
                                </SelectItem>
                                <SelectItem value="15m Queue" className="text-xs">
                                  15m Queue
                                </SelectItem>
                                <SelectItem value="Ticketed" className="text-xs">
                                  Ticketed
                                </SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-bold">
                          Quick Vibe / Caption
                        </Label>
                        <span className="text-[11px] font-medium text-muted-foreground">
                          {caption.length}/140
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pb-0.5">
                        {QUICK_MOMENT_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCaption(preset)}
                            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                              caption === preset
                                ? 'border-[#D9561F] bg-[#FFF5F0] text-[#B24112]'
                                : 'border-border bg-white text-muted-foreground hover:border-[#D9561F]/40 hover:text-foreground'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <Textarea
                        rows={2}
                        maxLength={140}
                        value={caption}
                        onChange={(e) => setCaption(e.target.value)}
                        placeholder="Quick note for friends deciding whether to head over…"
                        className="rounded-xl bg-muted/50 text-xs"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="h-10 w-full rounded-xl text-xs font-bold"
                    >
                      <Sparkles className="h-4 w-4 text-[#D9561F]" />
                      <span>Publish 24h Moment</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="pin">
              <Card className="rounded-xl py-0 shadow-xs">
                <CardContent className="p-5">
                  <form onSubmit={handlePinSubmit} className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-medium">
                          Tap Nagpur map to drop your event pin
                        </Label>
                        <Badge
                          variant="outline"
                          className="rounded-md font-mono text-[10px] text-[#0B6156]"
                        >
                          {pinCoords[1].toFixed(4)}, {pinCoords[0].toFixed(4)}
                        </Badge>
                      </div>

                      <div className="mt-2 h-52 overflow-hidden rounded-xl border border-border">
                        <div
                          ref={pickerMapContainerRef}
                          className="h-full w-full"
                        />
                      </div>

                      <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
                        {NAGPUR_ANCHORS.map((anchor) => (
                          <Button
                            key={anchor.id}
                            type="button"
                            size="xs"
                            variant="outline"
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
                            className="h-6 shrink-0 rounded-md px-2.5 text-[11px] font-medium"
                          >
                            {anchor.label.split(' / ')[0]}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold">
                        Event or Pop-up Title *
                      </Label>
                      <Input
                        type="text"
                        required
                        value={pinTitle}
                        onChange={(e) => setPinTitle(e.target.value)}
                        placeholder="e.g., VNIT Street Photography Walk"
                        className="h-10 rounded-xl bg-muted/50 text-xs font-medium"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Locality
                        </Label>
                        <Input
                          type="text"
                          value={pinArea}
                          onChange={(e) => setPinArea(e.target.value)}
                          className="h-9 rounded-xl bg-muted/50 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Category
                        </Label>
                        <Select
                          value={pinCategory}
                          onValueChange={(v) =>
                            v && setPinCategory(v as Category)
                          }
                        >
                          <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                            <SelectValue>
                              {CATEGORY_META[pinCategory].label}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {ALL_CATEGORIES.map((cat) => (
                              <SelectItem
                                key={cat}
                                value={cat}
                                className="text-xs"
                              >
                                {CATEGORY_META[cat].label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          When
                        </Label>
                        <Select
                          value={pinTimeBucket}
                          onValueChange={(v) =>
                            v && setPinTimeBucket(v as TimeLens)
                          }
                        >
                          <SelectTrigger className="h-9 w-full rounded-xl bg-muted/50 text-xs font-semibold">
                            <SelectValue>
                              {
                                {
                                  now: 'Right Now',
                                  today: 'Today',
                                  weekend: 'This Weekend',
                                  festival: 'Festival',
                                }[pinTimeBucket]
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="now" className="text-xs">
                              Right Now
                            </SelectItem>
                            <SelectItem value="today" className="text-xs">
                              Today
                            </SelectItem>
                            <SelectItem value="weekend" className="text-xs">
                              This Weekend
                            </SelectItem>
                            <SelectItem value="festival" className="text-xs">
                              Festival
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] font-semibold text-muted-foreground">
                          Entry Price (₹, 0 = Free)
                        </Label>
                        <Input
                          type="number"
                          min={0}
                          value={pinPrice}
                          onChange={(e) => setPinPrice(e.target.value)}
                          className="h-9 rounded-xl bg-muted/50 text-xs"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Input
                        type="text"
                        value={pinTimeLabel}
                        onChange={(e) => setPinTimeLabel(e.target.value)}
                        className="h-9 rounded-xl bg-muted/50 text-xs"
                      />
                      <Textarea
                        rows={2}
                        value={pinDesc}
                        onChange={(e) => setPinDesc(e.target.value)}
                        placeholder="Short description or meetup instructions…"
                        className="rounded-xl bg-muted/50 text-xs"
                      />
                    </div>

                    <Button
                      type="submit"
                      className="h-10 w-full rounded-xl bg-[#D9561F] text-xs font-bold text-white hover:bg-[#c24a18]"
                    >
                      <MapPin className="h-4 w-4" />
                      <span>Publish Pin to Nagpur Map</span>
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
