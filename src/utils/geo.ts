import * as turf from '@turf/turf';
import { polygonToCells, cellToBoundary, cellToLatLng } from 'h3-js';
import type { Feature, Polygon } from 'geojson';
import type { BuildingObstacle, LatLng } from '../types/garden';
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

export function projectBuildingShadow(obstacle: BuildingObstacle, sample: SolarSample): Feature<Polygon> | null {
  const shadowLength = estimateShadowLengthMeters(obstacle.heightMeters, sample.altitudeRadians);
  if (!Number.isFinite(shadowLength) || shadowLength <= 0) return null;

  // Shadow goes opposite the sun bearing.
  const shadowBearing = (sample.azimuthDegreesFromNorth + 180) % 360;
  const source = toPolygon(obstacle.footprint);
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
