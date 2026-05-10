export interface LatLng {
  lat: number;
  lng: number;
}

export interface BuildingObstacle {
  id: string;
  name: string;
  footprint: LatLng[];
  heightMeters: number;
  confidence: 'manual' | 'estimated' | 'unknown';
}

export interface HexSunCell {
  h3Index: string;
  center: LatLng;
  boundary: LatLng[];
  sunlightMinutes: number;
  shadeMinutes: number;
  category: SunlightCategory;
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
}
