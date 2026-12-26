import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { AlertTriangle, LocateFixed, Minus, Plus } from 'lucide-react';
import type { DiscoveryResult } from '../data/repository';
import { NAGPUR_BOUNDS, NAGPUR_CENTER } from '../data/nagpurSeed';
import type { DiscoveryItem, LngLat, RadiusKm } from '../types/rangat';
import { buildRadiusCircleGeoJSON, formatDistance } from '../utils/geo';
import { CATEGORY_META } from './CategoryMeta';
import { SmartImage } from './SmartImage';

interface NagpurMapProps {
  results: DiscoveryResult[];
  anchor: LngLat;
  anchorLabel: string;
  radiusKm: RadiusKm;
  selectedId: string | null;
  hoveredId: string | null;
  selectedAlertCircle?: { coordinates: LngLat; radiusM: number } | null;
  leftPaddingPx: number;
  topPaddingPx: number;
  bottomPaddingPx: number;
  flyToTarget: { coordinates: LngLat; zoom?: number; nonce: number } | null;
  onSelectItem: (id: string) => void;
  onHoverItem: (id: string | null) => void;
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
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function shortPinLabel(item: DiscoveryItem): string {
  const shortTitle = item.title
    .replace(' (Demo Route)', '')
    .replace(' (Preview)', '')
    .split(' ')
    .slice(0, 2)
    .join(' ');
  if (item.priceInr && item.priceInr > 0) {
    return `${shortTitle} · ₹${item.priceInr}`;
  }
  return shortTitle;
}

function itemsToGeoJSON(
  results: DiscoveryResult[],
  selectedId: string | null,
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: results.map(({ item }) => ({
      type: 'Feature',
      properties: {
        id: item.id,
        title: item.title,
        category: item.category,
        colorHex: CATEGORY_META[item.category].colorHex,
        isLiveNow: item.timeBuckets.includes('now') ? 1 : 0,
        isSelected: item.id === selectedId ? 1 : 0,
      },
      geometry: {
        type: 'Point',
        coordinates: item.coordinates,
      },
    })),
  };
}

export function NagpurMap({
  results,
  anchor,
  anchorLabel,
  radiusKm,
  selectedId,
  hoveredId,
  selectedAlertCircle = null,
  leftPaddingPx,
  topPaddingPx,
  bottomPaddingPx,
  flyToTarget,
  onSelectItem,
  onHoverItem,
}: NagpurMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const anchorMarkerRef = useRef<maplibregl.Marker | null>(null);
  const pinMarkersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const readyRef = useRef(false);
  const fallbackAppliedRef = useRef(false);

  const [zoomLevel, setZoomLevel] = useState(12.6);
  const [usingFallback, setUsingFallback] = useState(false);

  const latestPropsRef = useRef({
    results,
    anchor,
    radiusKm,
    selectedId,
    hoveredId,
    selectedAlertCircle,
    onSelectItem,
    onHoverItem,
  });
  latestPropsRef.current = {
    results,
    anchor,
    radiusKm,
    selectedId,
    hoveredId,
    selectedAlertCircle,
    onSelectItem,
    onHoverItem,
  };

  const showPillPins = zoomLevel >= 12.1 || results.length <= 7;

  const syncMapSources = () => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;

    const {
      results: r,
      anchor: a,
      radiusKm: rad,
      selectedId: sel,
      selectedAlertCircle: alertCircle,
    } = latestPropsRef.current;

    const itemsSource = map.getSource('rangat-items') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (itemsSource) {
      itemsSource.setData(itemsToGeoJSON(r, sel));
    }

    const radiusSource = map.getSource('rangat-radius') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (radiusSource) {
      radiusSource.setData(
        rad !== null
          ? buildRadiusCircleGeoJSON(a, rad)
          : { type: 'FeatureCollection', features: [] },
      );
    }

    const alertSource = map.getSource('rangat-alert-radius') as
      | maplibregl.GeoJSONSource
      | undefined;
    if (alertSource) {
      alertSource.setData(
        alertCircle
          ? buildRadiusCircleGeoJSON(
              alertCircle.coordinates,
              alertCircle.radiusM / 1000,
            )
          : { type: 'FeatureCollection', features: [] },
      );
    }
  };

  const installLayers = (map: maplibregl.Map) => {
    if (map.getSource('rangat-items')) {
      readyRef.current = true;
      syncMapSources();
      return;
    }

    const {
      results: r,
      anchor: a,
      radiusKm: rad,
      selectedId: sel,
      selectedAlertCircle: alertCircle,
    } = latestPropsRef.current;

    map.addSource('rangat-radius', {
      type: 'geojson',
      data:
        rad !== null
          ? buildRadiusCircleGeoJSON(a, rad)
          : { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'rangat-radius-fill',
      type: 'fill',
      source: 'rangat-radius',
      paint: {
        'fill-color': '#0F7A6C',
        'fill-opacity': 0.07,
      },
    });

    map.addLayer({
      id: 'rangat-radius-line',
      type: 'line',
      source: 'rangat-radius',
      paint: {
        'line-color': '#0F7A6C',
        'line-width': 2,
        'line-dasharray': [4, 3],
      },
    });

    map.addSource('rangat-alert-radius', {
      type: 'geojson',
      data: alertCircle
        ? buildRadiusCircleGeoJSON(
            alertCircle.coordinates,
            alertCircle.radiusM / 1000,
          )
        : { type: 'FeatureCollection', features: [] },
    });

    map.addLayer({
      id: 'rangat-alert-fill',
      type: 'fill',
      source: 'rangat-alert-radius',
      paint: {
        'fill-color': '#D9561F',
        'fill-opacity': 0.12,
      },
    });

    map.addLayer({
      id: 'rangat-alert-line',
      type: 'line',
      source: 'rangat-alert-radius',
      paint: {
        'line-color': '#D9561F',
        'line-width': 2,
        'line-dasharray': [3, 2],
      },
    });

    map.addSource('rangat-items', {
      type: 'geojson',
      data: itemsToGeoJSON(r, sel),
      cluster: true,
      clusterMaxZoom: 12,
      clusterRadius: 48,
    });

    map.addLayer({
      id: 'rangat-clusters',
      type: 'circle',
      source: 'rangat-items',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': [
          'step',
          ['get', 'point_count'],
          '#2E2A5B',
          5,
          '#D9561F',
          10,
          '#B33A62',
        ],
        'circle-radius': ['step', ['get', 'point_count'], 19, 5, 23, 10, 27],
        'circle-stroke-width': 3,
        'circle-stroke-color': '#FFFFFF',
      },
    });

    const style = map.getStyle();
    if (style && style.glyphs) {
      map.addLayer({
        id: 'rangat-cluster-count',
        type: 'symbol',
        source: 'rangat-items',
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 13,
        },
        paint: {
          'text-color': '#FFFFFF',
        },
      });
    }

    // Fallback WebGL circles visible only when zoomed far out & not clustered
    map.addLayer({
      id: 'rangat-points',
      type: 'circle',
      source: 'rangat-items',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-radius': 7,
        'circle-color': ['get', 'colorHex'],
        'circle-stroke-width': 2,
        'circle-stroke-color': '#FFFFFF',
        'circle-opacity': 0.9,
      },
    });

    readyRef.current = true;
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: DEFAULT_STYLE_URL,
      center: NAGPUR_CENTER,
      zoom: 12.6,
      minZoom: 9,
      maxZoom: 18,
      maxBounds: NAGPUR_BOUNDS,
      attributionControl: false,
    });

    map.setPadding({
      left: leftPaddingPx,
      top: topPaddingPx,
      bottom: bottomPaddingPx,
      right: 16,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    mapRef.current = map;

    map.on('load', () => {
      installLayers(map);
      setZoomLevel(map.getZoom());
    });

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    map.on('style.load', () => {
      if (fallbackAppliedRef.current) {
        installLayers(map);
      }
    });

    map.on('error', () => {
      if (!readyRef.current && !fallbackAppliedRef.current) {
        fallbackAppliedRef.current = true;
        setUsingFallback(true);
        map.setStyle(OSM_RASTER_FALLBACK);
      }
    });

    map.on('click', 'rangat-clusters', async (event) => {
      const feature = event.features?.[0];
      if (!feature) return;
      const clusterId = feature.properties?.cluster_id;
      if (typeof clusterId !== 'number') return;
      const source = map.getSource('rangat-items') as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;
      try {
        const expansionZoom = await source.getClusterExpansionZoom(clusterId);
        const coords = (feature.geometry as GeoJSON.Point).coordinates as LngLat;
        map.easeTo({
          center: coords,
          zoom: Math.max(expansionZoom + 0.6, 13),
          duration: 450,
        });
      } catch {
        // Ignore transient pan animation click.
      }
    });

    map.on('click', 'rangat-points', (event) => {
      const id = event.features?.[0]?.properties?.id;
      if (typeof id === 'string') {
        latestPropsRef.current.onSelectItem(id);
      }
    });

    const setPointer = () => {
      map.getCanvas().style.cursor = 'pointer';
    };
    const clearPointer = () => {
      map.getCanvas().style.cursor = '';
    };
    map.on('mouseenter', 'rangat-clusters', setPointer);
    map.on('mouseleave', 'rangat-clusters', clearPointer);
    map.on('mouseenter', 'rangat-points', setPointer);
    map.on('mouseleave', 'rangat-points', clearPointer);

    // Anchor marker (user's chosen area / GPS)
    const el = document.createElement('div');
    el.className = 'relative flex items-center justify-center';
    const ring = document.createElement('span');
    ring.className =
      'absolute h-7 w-7 rounded-full bg-[#0F7A6C]/25 animate-ping';
    const dot = document.createElement('span');
    dot.className =
      'relative h-3.5 w-3.5 rounded-full bg-[#0F7A6C] border-2 border-white shadow-md';
    el.append(ring, dot);

    anchorMarkerRef.current = new maplibregl.Marker({ element: el })
      .setLngLat(latestPropsRef.current.anchor)
      .addTo(map);

    return () => {
      readyRef.current = false;
      pinMarkersRef.current.forEach((m) => m.remove());
      pinMarkersRef.current.clear();
      anchorMarkerRef.current?.remove();
      anchorMarkerRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Keep map padding synced with floating left sheet on desktop
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setPadding({
      left: leftPaddingPx,
      top: topPaddingPx,
      bottom: bottomPaddingPx,
      right: 16,
    });
  }, [leftPaddingPx, topPaddingPx, bottomPaddingPx]);

  // Toggle WebGL point circles vs interactive DOM pill pins
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    if (map.getLayer('rangat-points')) {
      map.setLayoutProperty(
        'rangat-points',
        'visibility',
        showPillPins ? 'none' : 'visible',
      );
    }
  }, [showPillPins, zoomLevel]);

  // Sync GeoJSON sources & custom interactive DOM pill pins
  useEffect(() => {
    syncMapSources();
    anchorMarkerRef.current?.setLngLat(anchor);

    const map = mapRef.current;
    if (!map) return;

    // Rebuild pill pins cleanly when showing pills
    pinMarkersRef.current.forEach((m) => m.remove());
    pinMarkersRef.current.clear();

    if (!showPillPins) return;

    results.forEach(({ item }) => {
      const meta = CATEGORY_META[item.category];
      const isSelected = item.id === selectedId;
      const isHovered = item.id === hoveredId;
      const isLive = item.timeBuckets.includes('now');

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', item.title);
      btn.className = [
        'group flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold shadow-md transition-all duration-150 cursor-pointer border',
        isSelected
          ? 'bg-[#2E2A5B] text-white border-[#2E2A5B] scale-110 z-30 shadow-xl'
          : isHovered
            ? 'bg-[#D9561F] text-white border-[#D9561F] scale-110 z-20 shadow-lg'
            : 'bg-white text-[#18172B] border-slate-200/90 hover:scale-105 hover:border-[#2E2A5B]/40',
      ].join(' ');

      const dotWrap = document.createElement('span');
      dotWrap.className = 'relative flex h-2.5 w-2.5 shrink-0';

      if (isLive && !isSelected && !isHovered) {
        const pulse = document.createElement('span');
        pulse.className =
          'absolute inline-flex h-full w-full rounded-full opacity-70 animate-ping';
        pulse.style.backgroundColor = meta.colorHex;
        dotWrap.appendChild(pulse);
      }

      const dot = document.createElement('span');
      dot.className = 'relative inline-flex h-2.5 w-2.5 rounded-full';
      dot.style.backgroundColor =
        isSelected || isHovered ? '#FFFFFF' : meta.colorHex;
      dotWrap.appendChild(dot);

      const label = document.createElement('span');
      label.className = 'whitespace-nowrap tracking-tight';
      label.textContent = shortPinLabel(item);

      btn.append(dotWrap, label);

      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        latestPropsRef.current.onSelectItem(item.id);
      });
      btn.addEventListener('mouseenter', () => {
        latestPropsRef.current.onHoverItem(item.id);
      });
      btn.addEventListener('mouseleave', () => {
        latestPropsRef.current.onHoverItem(null);
      });

      const marker = new maplibregl.Marker({ element: btn, anchor: 'center' })
        .setLngLat(item.coordinates)
        .addTo(map);

      pinMarkersRef.current.set(item.id, marker);
    });
  }, [
    results,
    anchor,
    radiusKm,
    selectedId,
    hoveredId,
    selectedAlertCircle,
    showPillPins,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyToTarget) return;
    map.easeTo({
      center: flyToTarget.coordinates,
      zoom: flyToTarget.zoom ?? Math.max(map.getZoom(), 13.8),
      duration: 550,
    });
  }, [flyToTarget]);

  const hoveredResult = hoveredId
    ? results.find((r) => r.item.id === hoveredId) ?? null
    : null;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#EAEAF2]">
      <div ref={containerRef} className="h-full w-full" />

      {usingFallback && (
        <div className="pointer-events-none absolute bottom-14 left-3 z-10 flex items-center gap-1.5 rounded-full bg-amber-50/95 px-2.5 py-1 text-[11px] font-medium text-amber-900 shadow-sm ring-1 ring-amber-300">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-700" />
          <span>Using OpenStreetMap tiles</span>
        </div>
      )}

      {/* Desktop Hover Preview Card on Map */}
      {hoveredResult && hoveredResult.item.id !== selectedId && (
        <div className="pointer-events-none absolute right-4 top-[74px] z-20 hidden w-64 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/8 md:block">
          <SmartImage
            src={hoveredResult.item.imageUrl}
            fallbackSrc={hoveredResult.item.fallbackImageUrl}
            alt={hoveredResult.item.title}
            className="h-28 w-full"
          />
          <div className="p-2.5">
            <p className="truncate text-xs font-bold text-[#18172B]">
              {hoveredResult.item.title}
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-500">
              {hoveredResult.item.areaName} ·{' '}
              {formatDistance(hoveredResult.distanceMeters)}
            </p>
          </div>
        </div>
      )}

      {/* Map quick controls */}
      <div
        className={`absolute right-3 z-10 flex flex-col gap-1.5 transition-all ${
          bottomPaddingPx > 20 ? 'bottom-24' : 'bottom-12'
        }`}
      >
        <button
          type="button"
          onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
          aria-label="Zoom in"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-[#2E2A5B] shadow-md ring-1 ring-black/8 hover:bg-white active:scale-95"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
          aria-label="Zoom out"
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/95 text-[#2E2A5B] shadow-md ring-1 ring-black/8 hover:bg-white active:scale-95"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() =>
            mapRef.current?.easeTo({
              center: anchor,
              zoom: radiusKm === 2 ? 13.4 : radiusKm === 5 ? 12.6 : 11.8,
              duration: 450,
            })
          }
          title={`Center on ${anchorLabel}`}
          aria-label={`Center map on ${anchorLabel}`}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E2A5B] text-white shadow-md hover:bg-[#232049] active:scale-95"
        >
          <LocateFixed className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
