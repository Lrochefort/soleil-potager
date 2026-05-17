import SunCalc from 'suncalc';
import type { LatLng } from '../types/garden';

export interface SolarSample {
  time: Date;
  altitudeRadians: number;
  azimuthRadians: number;
  altitudeDegrees: number;
  azimuthDegreesFromNorth: number;
}

export function getSolarSamples(dateIso: string, location: LatLng, stepMinutes = 15): SolarSample[] {
  const dayStart = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(dayStart.getTime())) return [];

  const safeStepMinutes = Math.max(1, Math.floor(stepMinutes));
  const stepMs = safeStepMinutes * 60_000;
  const dayMs = 24 * 60 * 60_000;

  const samples: SolarSample[] = [];
  for (
    let t = dayStart.getTime();
    t < dayStart.getTime() + dayMs;
    t += stepMs
  ) {
    const time = new Date(t);
    const pos = SunCalc.getPosition(time, location.lat, location.lng);
    const altitudeDegrees = radiansToDegrees(pos.altitude);

    samples.push({
      time,
      altitudeRadians: pos.altitude,
      azimuthRadians: pos.azimuth,
      altitudeDegrees,
      // SunCalc azimuth is radians from south, positive westward.
      // Convert to bearing degrees from north, clockwise.
      azimuthDegreesFromNorth:
        (radiansToDegrees(pos.azimuth) + 180 + 360) % 360,
    });
  }
  return samples;
}

export function radiansToDegrees(radians: number): number {
  return radians * 180 / Math.PI;
}

export function estimateShadowLengthMeters(heightMeters: number, solarAltitudeRadians: number): number {
  if (solarAltitudeRadians <= 0) return Number.POSITIVE_INFINITY;
  return heightMeters / Math.tan(solarAltitudeRadians);
}
