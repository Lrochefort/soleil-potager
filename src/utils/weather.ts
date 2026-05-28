import type { LatLng, WeatherHourly } from "../types/garden";

const TODAY_ISO = new Date().toISOString().slice(0, 10);

function isArchiveDate(dateIso: string): boolean {
  return dateIso < TODAY_ISO;
}

function buildUrl(dateIso: string, location: LatLng): string {
  const base = isArchiveDate(dateIso)
    ? "https://archive-api.open-meteo.com/v1/era5"
    : "https://api.open-meteo.com/v1/forecast";

  const params = new URLSearchParams({
    latitude: String(location.lat),
    longitude: String(location.lng),
    hourly: "cloud_cover",
    start_date: dateIso,
    end_date: dateIso,
    timezone: "auto",
  });

  return `${base}?${params.toString()}`;
}

interface OpenMeteoResponse {
  hourly: {
    time: string[];
    cloud_cover: number[];
  };
}

/**
 * Fetch hourly cloud cover for a given date and location from Open-Meteo.
 * Returns 24 entries (one per hour), or throws if the request fails.
 */
export async function fetchWeatherHourly(
  dateIso: string,
  location: LatLng,
): Promise<WeatherHourly> {
  const url = buildUrl(dateIso, location);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `Open-Meteo returned ${response.status}: ${response.statusText}`,
    );
  }

  const data: OpenMeteoResponse = (await response.json()) as OpenMeteoResponse;
  const { time, cloud_cover } = data.hourly;

  const result: WeatherHourly = [];
  for (let i = 0; i < time.length; i++) {
    const t = time[i];
    const cc = cloud_cover[i];
    if (t === undefined || cc === undefined) continue;
    // Extract the hour from the ISO datetime string (e.g. "2026-05-19T14:00")
    const hour = new Date(t).getHours();
    result.push({ hour, cloudCoverPct: cc });
  }

  return result;
}
