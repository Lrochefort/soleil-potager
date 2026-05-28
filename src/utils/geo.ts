import * as turf from '@turf/turf';
import { polygonToCells, cellToBoundary, cellToLatLng } from 'h3-js';
import type { Feature, Polygon } from 'geojson';
import type { BuildingObstacle, LatLng, ObstacleType } from "../types/garden";
import { estimateShadowLengthMeters, type SolarSample } from './sun';

export function latLngToLngLat(point: LatLng): [number, number] {
  return [point.lng, point.lat];
}

export function lngLatToLatLng(point: [number, number]): LatLng {
  return { lng: point[0], lat: point[1] };
}

export function closeRing(points: LatLng[]): [number, number][] {
  const ring = points.map(latLngToLngLat);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) ring.push(first);
  return ring;
}

export function toPolygon(points: LatLng[]): Feature<Polygon> {
  return turf.polygon([closeRing(points)]);
}

export function centroid(points: LatLng[]): LatLng {
  const c = turf.centroid(toPolygon(points)).geometry.coordinates as [number, number];
  return lngLatToLatLng(c);
}

export function buildH3CellsForPolygon(points: LatLng[], resolution: number): string[] {
  const ring = points.map(p => [p.lat, p.lng] as [number, number]);
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) ring.push(first);
  return polygonToCells([ring], resolution);
}

export function h3BoundaryAsLatLng(h3Index: string): LatLng[] {
  return cellToBoundary(h3Index, false).map(([lat, lng]) => ({ lat, lng }));
}

export function h3CenterAsLatLng(h3Index: string): LatLng {
  const [lat, lng] = cellToLatLng(h3Index);
  return { lat, lng };
}

/** Colour used to render each obstacle type on the map. */
export const OBSTACLE_COLORS: Record<ObstacleType, string> = {
  building: '#64748b',
  tree: '#16a34a',
  fence: '#92400e',
  shed: '#7c3aed',
  pergola: '#0891b2',
};

/**
 * Returns a 12-sided polygon approximating a circle centred at `center`
 * with the given radius in metres.
 */
export function circleFootprint(center: LatLng, radiusMeters: number, sides = 12): LatLng[] {
  const cosLat = Math.cos(center.lat * Math.PI / 180);
  return Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * i) / sides;
    return {
      lat: center.lat + (radiusMeters * Math.sin(angle)) / 111_320,
      lng: center.lng + (radiusMeters * Math.cos(angle)) / (111_320 * cosLat),
    };
  });
}

/**
 * Returns the effective polygon footprint for an obstacle.
 * For trees, generates a circle approximation from footprint[0] + radiusMeters.
 */
export function effectiveFootprint(obstacle: BuildingObstacle): LatLng[] {
  if (obstacle.type === 'tree' && obstacle.radiusMeters && obstacle.footprint[0]) {
    return circleFootprint(obstacle.footprint[0], obstacle.radiusMeters);
  }
  return obstacle.footprint;
}

export function projectBuildingShadow(obstacle: BuildingObstacle, sample: SolarSample): Feature<Polygon> | null {
  const shadowLength = estimateShadowLengthMeters(obstacle.heightMeters, sample.altitudeRadians);
  if (!Number.isFinite(shadowLength) || shadowLength <= 0) return null;

  const fp = effectiveFootprint(obstacle);
  if (fp.length < 3) return null;

  // Shadow goes opposite the sun bearing.
  const shadowBearing = (sample.azimuthDegreesFromNorth + 180) % 360;
  const source = toPolygon(fp);
  const shifted = turf.transformTranslate(source, shadowLength / 1000, shadowBearing, { units: 'kilometers' });

  // Convex hull is a simple approximation of the swept shadow volume.
  const coords = [
    ...source.geometry.coordinates[0],
    ...shifted.geometry.coordinates[0],
  ];
  const points = turf.featureCollection(coords.map(coord => turf.point(coord)));
  const hull = turf.convex(points);
  return hull as Feature<Polygon> | null;
}

export function pointInAnyShadow(point: LatLng, shadows: Array<Feature<Polygon> | null>): boolean {
  const p = turf.point(latLngToLngLat(point));
  return shadows.some(shadow => shadow ? turf.booleanPointInPolygon(p, shadow) : false);
}
