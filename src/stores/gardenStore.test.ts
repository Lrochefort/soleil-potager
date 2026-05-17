import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useGardenStore } from './gardenStore';

// Worker is not available in jsdom — mock it to use the sync fallback.
vi.stubGlobal('Worker', class {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  postMessage() { this.onerror?.({ message: 'error' } as ErrorEvent); }
  terminate() {}
});

const pointA = { lat: 45.5279, lng: -73.5922 };
const pointB = { lat: 45.5281, lng: -73.5910 };
const pointC = { lat: 45.5274, lng: -73.5908 };

describe('garden store drawing flow', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('adds points only in drawing mode', () => {
    const store = useGardenStore();

    store.addDraftPoint(pointA);
    expect(store.draftPolygon).toHaveLength(0);

    store.startDrawingPolygon();
    store.addDraftPoint(pointA);
    store.addDraftPoint(pointB);

    expect(store.draftPolygon).toEqual([pointA, pointB]);
    expect(store.drawingMode).toBe(true);
  });

  it('removes last draft point while drawing', () => {
    const store = useGardenStore();
    store.startDrawingPolygon();
    store.addDraftPoint(pointA);
    store.addDraftPoint(pointB);
    store.addDraftPoint(pointC);

    store.removeLastDraftPoint();

    expect(store.draftPolygon).toEqual([pointA, pointB]);
  });

  it('does not commit an invalid polygon', () => {
    const store = useGardenStore();
    const initialPolygon = [...store.gardenPolygon];

    store.startDrawingPolygon();
    store.addDraftPoint(pointA);
    store.addDraftPoint(pointB);

    const committed = store.commitDraftPolygon();

    expect(committed).toBe(false);
    expect(store.gardenPolygon).toEqual(initialPolygon);
    expect(store.drawingMode).toBe(true);
  });

  it('commits a valid polygon and exits drawing mode', () => {
    const store = useGardenStore();

    store.startDrawingPolygon();
    store.addDraftPoint(pointA);
    store.addDraftPoint(pointB);
    store.addDraftPoint(pointC);

    const committed = store.commitDraftPolygon();

    expect(committed).toBe(true);
    expect(store.gardenPolygon).toEqual([pointA, pointB, pointC]);
    expect(store.draftPolygon).toEqual([]);
    expect(store.drawingMode).toBe(false);
  });

  it('commits a simplified polygon with finite coordinates', () => {
    const store = useGardenStore();
    const points = [
      { lat: 45.52790, lng: -73.59220 },
      { lat: 45.52798, lng: -73.59200 },
      { lat: 45.52806, lng: -73.59176 },
      { lat: 45.52810, lng: -73.59148 },
      { lat: 45.52808, lng: -73.59116 },
      { lat: 45.52800, lng: -73.59092 },
      { lat: 45.52784, lng: -73.59080 },
      { lat: 45.52764, lng: -73.59078 },
      { lat: 45.52746, lng: -73.59090 },
      { lat: 45.52734, lng: -73.59120 },
      { lat: 45.52730, lng: -73.59170 },
    ];

    store.startDrawingPolygon();
    points.forEach(point => store.addDraftPoint(point));

    const committed = store.commitDraftPolygon();

    expect(committed).toBe(true);
    expect(store.drawingMode).toBe(false);
    expect(store.gardenPolygon.length).toBeGreaterThanOrEqual(3);
    expect(store.gardenPolygon.every(point => Number.isFinite(point.lat) && Number.isFinite(point.lng))).toBe(true);
  });

  it('cancels drawing and clears draft points', () => {
    const store = useGardenStore();

    store.startDrawingPolygon();
    store.addDraftPoint(pointA);
    store.addDraftPoint(pointB);

    store.cancelDrawingPolygon();

    expect(store.drawingMode).toBe(false);
    expect(store.draftPolygon).toEqual([]);
  });
});

describe('garden store timeline state', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('starts with no timeline slots and aggregate mode', () => {
    const store = useGardenStore();
    expect(store.slotTimes).toHaveLength(0);
    expect(store.currentTimeIndex).toBe(-1);
    expect(store.isTimelineMode).toBe(false);
  });

  it('setTimeIndex clamps to valid range', () => {
    const store = useGardenStore();
    // Manually inject slot times to test clamping.
    (store.slotTimes as string[]).push('2026-05-11T06:00:00.000Z', '2026-05-11T06:15:00.000Z');

    store.setTimeIndex(0);
    expect(store.currentTimeIndex).toBe(0);
    expect(store.isTimelineMode).toBe(true);

    store.setTimeIndex(99); // beyond array length
    expect(store.currentTimeIndex).toBe(1); // clamped to last slot

    store.setTimeIndex(-1); // back to aggregate
    expect(store.isTimelineMode).toBe(false);
  });

  it('currentTimeLabel formats HH:MM from ISO', () => {
    const store = useGardenStore();
    const iso = "2026-05-11T10:30:00.000Z";
    (store.slotTimes as string[]).push(iso);
    store.setTimeIndex(0);
    const d = new Date(iso);
    const expected = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    expect(store.currentTimeLabel).toBe(expected);
  });
});
