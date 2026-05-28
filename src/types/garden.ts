export interface LatLng {
  lat: number;
  lng: number;
}

export type ObstacleType = "building" | "tree" | "fence" | "shed" | "pergola";

export interface BuildingObstacle {
  id: string;
  name: string;
  type: ObstacleType;
  footprint: LatLng[];
  heightMeters: number;
  /** Radius in metres — required when type is 'tree'. footprint[0] is the centre point. */
  radiusMeters?: number;
  confidence: "manual" | "estimated" | "unknown";
}

export interface WeatherHourlyEntry {
  hour: number;
  cloudCoverPct: number;
}

export type WeatherHourly = WeatherHourlyEntry[];

export interface TimeSlot {
  /** ISO time string for this sample */
  timeIso: string;
  /** Minutes past midnight (local) for positioning on a timeline axis */
  minuteOfDay: number;
  sunlit: boolean;
  /** Cloud cover percentage (0–100) at this time slot, if weather data was available */
  cloudCoverPct?: number;
}

export interface HexSunCell {
  h3Index: string;
  center: LatLng;
  boundary: LatLng[];
  sunlightMinutes: number;
  shadeMinutes: number;
  category: SunlightCategory;
  /** One entry per 15-min solar sample across the day */
  timeline: TimeSlot[];
}

export type SunlightCategory = 'full-sun' | 'partial-sun' | 'partial-shade' | 'shade';

export interface CropRecommendation {
  crop: string;
  reason: string;
  matchScore: number;
}

export interface SimulationOptions {
  date: string;
  stepMinutes: number;
  h3Resolution: number;
  /** Hourly cloud cover data to apply attenuation. If absent, simulation is purely geometric. */
  weatherHourly?: WeatherHourly;
}
