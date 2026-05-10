/// <reference types="vite/client" />

declare module 'suncalc' {
  export interface SunPosition {
    azimuth: number;
    altitude: number;
  }
  export function getPosition(date: Date, latitude: number, longitude: number): SunPosition;
  export function getTimes(date: Date, latitude: number, longitude: number): Record<string, Date>;
}
