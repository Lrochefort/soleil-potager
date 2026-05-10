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
  const date = new Date(`${dateIso}T12:00:00`);
  const times = SunCalc.getTimes(date, location.lat, location.lng);
  const sunrise = times.sunrise;
  const sunset = times.sunset;

  if (!sunrise || !sunset || Number.isNaN(sunrise.getTime()) || Number.isNaN(sunset.getTime())) {
    return [];
  }

  const samples: SolarSample[] = [];
  for (let t = sunrise.getTime(); t <= sunset.getTime(); t += stepMinutes * 60_000) {
    const time = new Date(t);
    const pos = SunCalc.getPosition(time, location.lat, location.lng);
    const altitudeDegrees = radiansToDegrees(pos.altitude);

    if (altitudeDegrees <= 0) continue;

    samples.push({
      time,
      altitudeRadians: pos.altitude,
      azimuthRadians: pos.azimuth,
      altitudeDegrees,
      // SunCalc azimuth is radians from south, positive westward.
      // Convert to bearing degrees from north, clockwise.
      azimuthDegreesFromNorth: (radiansToDegrees(pos.azimuth) + 180 + 360) % 360,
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
