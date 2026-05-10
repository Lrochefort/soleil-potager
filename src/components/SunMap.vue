<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue';
import maplibregl, { type GeoJSONSource, type Map } from 'maplibre-gl';
import type { FeatureCollection, Polygon } from 'geojson';
import { useGardenStore } from '../stores/gardenStore';
import { closeRing } from '../utils/geo';

const store = useGardenStore();
let map: Map | null = null;

// --- Pointer/touch drawing state ---
let isPointerDrawing = false;
let lastSampleTime = 0;
const SAMPLE_INTERVAL_MS = 40; // ~25 points/s max
let currentDraftPoints: { lat: number; lng: number }[] = [];
let activePointerId: number | null = null;

function stopPointerEvent(e: PointerEvent): void {
  e.preventDefault();
  e.stopPropagation();
}

function getMapLatLng(clientX: number, clientY: number): { lat: number; lng: number } | null {
  if (!map) return null;
  const canvas = map.getCanvas();
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const lngLat = map.unproject([x, y]);
  return { lat: lngLat.lat, lng: lngLat.lng };
}

function onCanvasPointerDown(e: PointerEvent): void {
  if (!store.drawingMode) return;
  // Only primary pointer (finger or left mouse), ignore secondary touches
  if (!e.isPrimary) return;
  stopPointerEvent(e);
  // Keep all move/up events bound to the same pointer so the draw does not drop.
  (e.currentTarget as Element | null)?.setPointerCapture?.(e.pointerId);
  activePointerId = e.pointerId;
  setMapInteractivity(false);
  isPointerDrawing = true;
  lastSampleTime = 0;
  currentDraftPoints = [];
  const pt = getMapLatLng(e.clientX, e.clientY);
  if (pt) {
    currentDraftPoints.push(pt);
    store.setDraftPolygon([...currentDraftPoints]);
  }
}

function onCanvasPointerMove(e: PointerEvent): void {
  if (!store.drawingMode || !isPointerDrawing || !e.isPrimary) return;
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  stopPointerEvent(e);
  const now = performance.now();
  if (now - lastSampleTime < SAMPLE_INTERVAL_MS) return;
  lastSampleTime = now;
  const pt = getMapLatLng(e.clientX, e.clientY);
  if (pt) {
    currentDraftPoints.push(pt);
    store.setDraftPolygon([...currentDraftPoints]);
  }
}

function onCanvasPointerUp(e: PointerEvent): void {
  if (!e.isPrimary) return;
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  stopPointerEvent(e);
  (e.currentTarget as Element | null)?.releasePointerCapture?.(e.pointerId);
  activePointerId = null;
  isPointerDrawing = false;
}

function onCanvasPointerCancel(e: PointerEvent): void {
  if (!e.isPrimary) return;
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  stopPointerEvent(e);
  (e.currentTarget as Element | null)?.releasePointerCapture?.(e.pointerId);
  activePointerId = null;
  isPointerDrawing = false;
}

function setMapInteractivity(enabled: boolean): void {
  if (!map) return;
  if (enabled) {
    map.dragPan.enable();
    map.scrollZoom.enable();
    map.touchZoomRotate.enable();
    map.touchPitch?.enable?.();
    map.doubleClickZoom.enable();
    map.dragRotate.enable();
    map.keyboard.enable();
    map.boxZoom.enable();
  } else {
    map.dragPan.disable();
    map.scrollZoom.disable();
    map.touchZoomRotate.disable();
    map.touchPitch?.disable?.();
    map.doubleClickZoom.disable();
    map.dragRotate.disable();
    map.keyboard.disable();
    map.boxZoom.disable();
  }
}

function categoryColor(category: string): string {
  return ({
    'full-sun': '#f59e0b',
    'partial-sun': '#facc15',
    'partial-shade': '#84cc16',
    'shade': '#0ea5e9',
  } as Record<string, string>)[category] ?? '#94a3b8';
}

function hexFeatureCollection(): FeatureCollection<Polygon> {
  return {
    type: 'FeatureCollection',
    features: store.cells.map(cell => ({
      type: 'Feature',
      properties: {
        h3Index: cell.h3Index,
        sunlightMinutes: cell.sunlightMinutes,
        shadeMinutes: cell.shadeMinutes,
        category: cell.category,
        fill: categoryColor(cell.category),
      },
      geometry: {
        type: 'Polygon',
        coordinates: [closeRing(cell.boundary)],
      },
    })),
  };
}

function gardenFeatureCollection(): FeatureCollection<Polygon> {
  if (!store.gardenPolygon.length) {
    return { type: 'FeatureCollection', features: [] };
  }

  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [closeRing(store.gardenPolygon)] },
    }],
  };
}

function draftFeatureCollection(): FeatureCollection<Polygon> {
  if (store.draftPolygon.length < 3) {
    return {
      type: 'FeatureCollection',
      features: [],
    };
  }

  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'Polygon',
          coordinates: [closeRing(store.draftPolygon)],
        },
      },
    ],
  };
}

function updateSources(): void {
  if (!map) return;
  const hexSource = map.getSource('hex-cells') as GeoJSONSource | undefined;
  const gardenSource = map.getSource('garden') as GeoJSONSource | undefined;
  const draftSource = map.getSource('garden-draft') as GeoJSONSource | undefined;
  hexSource?.setData(hexFeatureCollection());
  gardenSource?.setData(gardenFeatureCollection());
  draftSource?.setData(draftFeatureCollection());
}

onMounted(() => {
  const center = store.gardenPolygon[0] ?? { lat: 45.5277, lng: -73.5916 };
  map = new maplibregl.Map({
    container: 'map',
    style: {
      version: 8,
      sources: {
        'osm-streets': {
          type: 'raster',
          tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
          tileSize: 256,
          attribution: '© OpenStreetMap contributors',
          maxzoom: 19,
        },
      },
      layers: [
        {
          id: 'osm-streets',
          type: 'raster',
          source: 'osm-streets',
          minzoom: 0,
          maxzoom: 22,
        },
      ],
    },
    center: [center.lng, center.lat],
    zoom: 18,
  });

  map.addControl(new maplibregl.NavigationControl(), 'top-right');

  map.on('load', () => {
    map?.addSource('garden', { type: 'geojson', data: gardenFeatureCollection() });
    map?.addLayer({
      id: 'garden-outline',
      type: 'line',
      source: 'garden',
      paint: { 'line-color': '#064e3b', 'line-width': 3 },
    });

    map?.addSource('hex-cells', { type: 'geojson', data: hexFeatureCollection() });
    map?.addLayer({
      id: 'hex-fill',
      type: 'fill',
      source: 'hex-cells',
      paint: {
        'fill-color': ['get', 'fill'],
        'fill-opacity': 0.58,
      },
    });
    map?.addLayer({
      id: 'hex-outline',
      type: 'line',
      source: 'hex-cells',
      paint: { 'line-color': '#0f172a', 'line-width': 0.5, 'line-opacity': 0.35 },
    });

    map?.addSource('garden-draft', { type: 'geojson', data: draftFeatureCollection() });
    map?.addLayer({
      id: 'garden-draft-fill',
      type: 'fill',
      source: 'garden-draft',
      paint: {
        'fill-color': '#16a34a',
        'fill-opacity': 0.15,
      },
    });
    map?.addLayer({
      id: 'garden-draft-outline',
      type: 'line',
      source: 'garden-draft',
      paint: {
        'line-color': '#16a34a',
        'line-width': 2,
        'line-dasharray': [2, 1],
      },
    });

    map?.on('click', event => {
      // Click-to-add-point only when not in pointer-draw mode (desktop fallback)
      if (!store.drawingMode || isPointerDrawing) return;
      store.addDraftPoint({ lat: event.lngLat.lat, lng: event.lngLat.lng });
    });

    // Attach pointer events for continuous tactile/mouse drawing
    const canvas = map?.getCanvas();
    if (canvas) {
      canvas.addEventListener('pointerdown', onCanvasPointerDown, { capture: true, passive: false });
      canvas.addEventListener('pointermove', onCanvasPointerMove, { capture: true, passive: false });
      canvas.addEventListener('pointerup', onCanvasPointerUp, { capture: true, passive: false });
      canvas.addEventListener('pointercancel', onCanvasPointerCancel, { capture: true, passive: false });
    }

    // If drawing mode was enabled before map load, ensure handlers are disabled now.
    setMapInteractivity(!store.drawingMode);
    updateSources();
  });

  store.simulate();
});

onUnmounted(() => {
  const canvas = map?.getCanvas();
  if (canvas) {
    canvas.removeEventListener('pointerdown', onCanvasPointerDown, true);
    canvas.removeEventListener('pointermove', onCanvasPointerMove, true);
    canvas.removeEventListener('pointerup', onCanvasPointerUp, true);
    canvas.removeEventListener('pointercancel', onCanvasPointerCancel, true);
  }
});

watch(() => store.drawingMode, (active) => {
  setMapInteractivity(!active);
});


watch(() => store.cells, updateSources, { deep: true });
watch(() => store.gardenPolygon, updateSources, { deep: true });
watch(() => store.draftPolygon, updateSources, { deep: true });
</script>

<template>
  <div id="map" :class="['map', { 'map-drawing': store.drawingMode }]"></div>
</template>
