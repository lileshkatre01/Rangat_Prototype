import type { LngLat } from '../types/rangat';

const EARTH_RADIUS_M = 6_371_000;

/**
 * Computes great-circle distance in meters between two [lng, lat] points.
 */
export function haversineDistanceMeters(a: LngLat, b: LngLat): number {
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const h =
    sinLat * sinLat +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * sinLng * sinLng;

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters / 10) * 10} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatFreshness(minutesAgo: number): string {
  if (minutesAgo <= 1) return 'Updated just now';
  if (minutesAgo < 60) return `Updated ${minutesAgo}m ago`;
  const hours = Math.floor(minutesAgo / 60);
  return `Updated ${hours}h ago`;
}

/**
 * Converts [longitude, latitude] into a free Google Maps Directions link.
 * Google Maps expects lat,lng in the query string.
 */
export function buildGoogleMapsDirectionsUrl([lng, lat]: LngLat): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat.toFixed(6)},${lng.toFixed(6)}`;
}

/**
 * Generates a GeoJSON Polygon approximating a circle of radiusKm around [lng, lat].
 */
export function buildRadiusCircleGeoJSON(
  center: LngLat,
  radiusKm: number,
  steps = 64,
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  const [centerLng, centerLat] = center;
  const latRad = (centerLat * Math.PI) / 180;
  const degLat = radiusKm / 110.574;
  const degLng = radiusKm / (111.32 * Math.cos(latRad));

  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i += 1) {
    const theta = (i / steps) * 2 * Math.PI;
    ring.push([
      centerLng + degLng * Math.cos(theta),
      centerLat + degLat * Math.sin(theta),
    ]);
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { radiusKm },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      },
    ],
  };
}
