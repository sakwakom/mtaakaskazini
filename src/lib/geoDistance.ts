/**
 * geoDistance.ts
 * Pure Haversine distance utilities for stadium proximity discovery.
 * Zero database or browser side effects; missing coordinates stay missing (no fabricated points).
 */
export interface GeoPoint {
  lat: number
  lng: number
}

const EARTH_RADIUS_KM = 6371.0088

export function isValidLatLng(lat: unknown, lng: unknown): lat is number {
  if (typeof lat !== 'number' || typeof lng !== 'number') return false
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180
}

export function isValidPoint(point: Partial<GeoPoint> | null | undefined): point is GeoPoint {
  if (!point) return false
  return isValidLatLng(point.lat, point.lng) && typeof point.lng === 'number'
}

const toRad = (deg: number) => (deg * Math.PI) / 180

/**
 * Great-circle Haversine distance in kilometers between two valid lat/lng points.
 * Returns null if either coordinate is missing or out of bounds.
 */
export function haversineDistanceKm(
  a: Partial<GeoPoint> | null | undefined,
  b: Partial<GeoPoint> | null | undefined,
): number | null {
  if (!isValidPoint(a) || !isValidPoint(b)) return null
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)
  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng
  const clamped = Math.min(1, Math.max(0, h))
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(clamped))
}

export function formatDistanceKm(distanceKm: number | null): string | null {
  if (distanceKm == null || !Number.isFinite(distanceKm) || distanceKm < 0) return null
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m`
  return `${distanceKm.toFixed(1)} km`
}

/**
 * Returns items sorted nearest-first relative to `origin`.
 * Items without valid coordinates are preserved at the end with `distanceKm: null`
 * (never invented or silently dropped).
 */
export function sortVenuesByDistance<T extends { lat?: number | null; lng?: number | null }>(
  venues: readonly T[],
  origin: Partial<GeoPoint> | null | undefined,
  maxKm?: number,
): Array<T & { distanceKm: number | null }> {
  const withDist = venues.map((v) => ({
    ...v,
    distanceKm: haversineDistanceKm(origin, { lat: v.lat ?? undefined, lng: v.lng ?? undefined }),
  }))

  const filtered =
    maxKm != null && Number.isFinite(maxKm) && maxKm >= 0
      ? withDist.filter((v) => v.distanceKm != null && v.distanceKm <= maxKm)
      : withDist

  return filtered.sort((a, b) => {
    if (a.distanceKm == null && b.distanceKm == null) return 0
    if (a.distanceKm == null) return 1
    if (b.distanceKm == null) return -1
    return a.distanceKm - b.distanceKm
  })
}
