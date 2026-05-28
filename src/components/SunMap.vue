<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import maplibregl, { type GeoJSONSource, type Map } from 'maplibre-gl';
import type { FeatureCollection, Point, Polygon } from 'geojson';
import { useGardenStore } from '../stores/gardenStore';
import { closeRing, effectiveFootprint, OBSTACLE_COLORS } from '../utils/geo';

const store = useGardenStore();
let map: Map | null = null;
const isPointsWidgetOpen = ref(true);
const selectedDraftPointIndex = ref<number | null>(null);
const draggedDraftPointIndex = ref<number | null>(null);
const selectedDraftPoint = computed(() => {
  const index = selectedDraftPointIndex.value;
  return index === null ? null : (store.draftPolygon[index] ?? null);
});

// --- Pointer/touch drawing state ---
let isPointerDrawing = false;
let activePointerId: number | null = null;
const activeTouchPointers = new Set<number>();
let pointerDownPosition: { x: number; y: number } | null = null;
const TAP_MOVE_TOLERANCE_PX = 8;

function resetDrawingState(): void {
  isPointerDrawing = false;
  activePointerId = null;
  activeTouchPointers.clear();
  pointerDownPosition = null;
}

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

function selectDraftPoint(index: number): void {
  if (index < 0 || index >= store.draftPolygon.length) return;
  selectedDraftPointIndex.value = index;
}

function removeDraftPoint(index: number): void {
  if (index < 0 || index >= store.draftPolygon.length) return;
  const updated = store.draftPolygon.filter((_, i) => i !== index);
  store.setDraftPolygon(updated);

  const selected = selectedDraftPointIndex.value;
  if (selected === null) return;
  if (selected === index) {
    selectedDraftPointIndex.value = null;
  } else if (selected > index) {
    selectedDraftPointIndex.value = selected - 1;
  }
}

function moveDraftPoint(fromIndex: number, toIndex: number): void {
  if (fromIndex === toIndex) return;
  if (fromIndex < 0 || fromIndex >= store.draftPolygon.length) return;
  if (toIndex < 0 || toIndex >= store.draftPolygon.length) return;

  const updated = [...store.draftPolygon];
  const [moved] = updated.splice(fromIndex, 1);
  if (!moved) return;
  updated.splice(toIndex, 0, moved);
  store.setDraftPolygon(updated);

  const selected = selectedDraftPointIndex.value;
  if (selected === null) return;
  if (selected === fromIndex) {
    selectedDraftPointIndex.value = toIndex;
    return;
  }
  if (fromIndex < toIndex && selected > fromIndex && selected <= toIndex) {
    selectedDraftPointIndex.value = selected - 1;
    return;
  }
  if (toIndex < fromIndex && selected >= toIndex && selected < fromIndex) {
    selectedDraftPointIndex.value = selected + 1;
  }
}

function onDraftPointDragStart(index: number, event: DragEvent): void {
  draggedDraftPointIndex.value = index;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
  }
}

function onDraftPointDragOver(event: DragEvent): void {
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
}

function onDraftPointDrop(targetIndex: number, event: DragEvent): void {
  event.preventDefault();
  const sourceIndex = draggedDraftPointIndex.value;
  if (sourceIndex === null) return;
  moveDraftPoint(sourceIndex, targetIndex);
  draggedDraftPointIndex.value = null;
}

function onDraftPointDragEnd(): void {
  draggedDraftPointIndex.value = null;
}

function updateSelectedDraftPointCoordinate(field: 'lat' | 'lng', rawValue: string): void {
  const index = selectedDraftPointIndex.value;
  if (index === null) return;
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return;
  const point = store.draftPolygon[index];
  if (!point) return;
  const updated = [...store.draftPolygon];
  updated[index] = {
    ...point,
    [field]: value,
  };
  store.setDraftPolygon(updated);
}

function selectDraftPointAtScreenPosition(clientX: number, clientY: number): boolean {
  if (!map) return false;
  const canvas = map.getCanvas();
  const rect = canvas.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const features = map.queryRenderedFeatures([x, y], {
    layers: ['garden-draft-points-inner', 'garden-draft-points-outer'],
  });
  const rawIndex = features[0]?.properties?.index;
  if (rawIndex === undefined || rawIndex === null) return false;
  const index = Number(rawIndex);
  if (!Number.isInteger(index)) return false;
  selectDraftPoint(index);
  return true;
}

function onDraftPointLayerClick(event: { features?: Array<{ properties?: { index?: unknown } }> }): void {
  const rawIndex = event.features?.[0]?.properties?.index;
  if (rawIndex === undefined || rawIndex === null) return;
  const index = Number(rawIndex);
  if (!Number.isInteger(index)) return;
  selectDraftPoint(index);
}

function onCanvasPointerDown(e: PointerEvent): void {
  if (!store.drawingMode) return;
  if (e.pointerType === 'touch') {
    activeTouchPointers.add(e.pointerId);
    // Two-finger gesture should move/zoom the map instead of drawing.
    if (activeTouchPointers.size >= 2) {
      const canvas = e.currentTarget as Element | null;
      if (activePointerId !== null) {
        canvas?.releasePointerCapture?.(activePointerId);
      }
      resetDrawingState();
      return;
    }
  }
  // Only primary pointer (finger or left mouse), ignore secondary touches
  if (!e.isPrimary) return;
  stopPointerEvent(e);
  activePointerId = e.pointerId;
  pointerDownPosition = { x: e.clientX, y: e.clientY };
  isPointerDrawing = false;
  (e.currentTarget as Element | null)?.setPointerCapture?.(e.pointerId);
}

function onCanvasPointerMove(e: PointerEvent): void {
  if (!store.drawingMode || !e.isPrimary) return;
  if (activeTouchPointers.size >= 2) {
    isPointerDrawing = false;
    pointerDownPosition = null;
    return;
  }
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  if (!pointerDownPosition) return;

  const deltaX = e.clientX - pointerDownPosition.x;
  const deltaY = e.clientY - pointerDownPosition.y;
  if (Math.hypot(deltaX, deltaY) > TAP_MOVE_TOLERANCE_PX) {
    isPointerDrawing = true;
  }
}

function onCanvasPointerUp(e: PointerEvent): void {
  const shouldAddPoint = (
    store.drawingMode
    && e.isPrimary
    && activeTouchPointers.size < 2
    && activePointerId === e.pointerId
    && pointerDownPosition !== null
    && !isPointerDrawing
  );

  if (e.pointerType === 'touch') {
    activeTouchPointers.delete(e.pointerId);
  }
  if (!e.isPrimary) return;
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  stopPointerEvent(e);
  (e.currentTarget as Element | null)?.releasePointerCapture?.(e.pointerId);

  if (shouldAddPoint) {
    if (selectDraftPointAtScreenPosition(e.clientX, e.clientY)) {
      activePointerId = null;
      pointerDownPosition = null;
      isPointerDrawing = false;
      return;
    }
    const point = getMapLatLng(e.clientX, e.clientY);
    if (point) {
      store.addDraftPoint(point);
      selectedDraftPointIndex.value = store.draftPolygon.length - 1;
    }
  }

  activePointerId = null;
  pointerDownPosition = null;
  isPointerDrawing = false;
}

function onCanvasPointerCancel(e: PointerEvent): void {
  if (e.pointerType === 'touch') {
    activeTouchPointers.delete(e.pointerId);
  }
  if (!e.isPrimary) return;
  if (activePointerId !== null && e.pointerId !== activePointerId) return;
  stopPointerEvent(e);
  (e.currentTarget as Element | null)?.releasePointerCapture?.(e.pointerId);
  activePointerId = null;
  pointerDownPosition = null;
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
    // Disable all interactions while drawing to prevent map movement.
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
  const timeIndex = store.currentTimeIndex;
  const timelineMode = store.isTimelineMode;

  return {
    type: 'FeatureCollection',
    features: store.cells.map(cell => {
      let fill: string;
      if (timelineMode) {
        const slot = cell.timeline[timeIndex];
        fill = slot?.sunlit ? '#f59e0b' : '#0ea5e9';
      } else {
        fill = categoryColor(cell.category);
      }
      return {
        type: 'Feature',
        properties: {
          h3Index: cell.h3Index,
          sunlightMinutes: cell.sunlightMinutes,
          shadeMinutes: cell.shadeMinutes,
          category: cell.category,
          fill,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [closeRing(cell.boundary)],
        },
      };
    }),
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

function draftPointsFeatureCollection(): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: store.draftPolygon.map((point, index) => ({
      type: 'Feature',
      properties: { index },
      geometry: {
        type: 'Point',
        coordinates: [point.lng, point.lat],
      },
    })),
  };
}

function obstacleFeatureCollection(): FeatureCollection<Polygon> {
  return {
    type: 'FeatureCollection',
    features: store.obstacles
      .map(obstacle => {
        const fp = effectiveFootprint(obstacle);
        if (fp.length < 3) return null;
        return {
          type: 'Feature' as const,
          properties: {
            id: obstacle.id,
            name: obstacle.name,
            color: OBSTACLE_COLORS[obstacle.type],
            label: obstacle.name,
          },
          geometry: {
            type: 'Polygon' as const,
            coordinates: [closeRing(fp)],
          },
        };
      })
      .filter(Boolean) as FeatureCollection<Polygon>['features'],
  };
}

function updateSources(): void {
  if (!map) return;
  const hexSource = map.getSource('hex-cells') as GeoJSONSource | undefined;
  const gardenSource = map.getSource('garden') as GeoJSONSource | undefined;
  const draftSource = map.getSource('garden-draft') as GeoJSONSource | undefined;
  const draftPointsSource = map.getSource('garden-draft-points') as GeoJSONSource | undefined;
  const obstacleSource = map.getSource('obstacles') as GeoJSONSource | undefined;
  hexSource?.setData(hexFeatureCollection());
  gardenSource?.setData(gardenFeatureCollection());
  draftSource?.setData(draftFeatureCollection());
  draftPointsSource?.setData(draftPointsFeatureCollection());
  obstacleSource?.setData(obstacleFeatureCollection());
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

    map?.addSource('obstacles', { type: 'geojson', data: obstacleFeatureCollection() });
    map?.addLayer({
      id: 'obstacles-fill',
      type: 'fill',
      source: 'obstacles',
      paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.35 },
    });
    map?.addLayer({
      id: 'obstacles-outline',
      type: 'line',
      source: 'obstacles',
      paint: { 'line-color': ['get', 'color'], 'line-width': 1.5 },
    });

    // Obstacle hover popup
    const obstaclePopup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });
    map?.on('mouseenter', 'obstacles-fill', (e) => {
      if (!map) return;
      map.getCanvas().style.cursor = 'pointer';
      const feature = e.features?.[0];
      if (!feature) return;
      const name = feature.properties?.name as string ?? '';
      obstaclePopup.setLngLat(e.lngLat).setHTML(`<strong>${name}</strong>`).addTo(map);
    });
    map?.on('mouseleave', 'obstacles-fill', () => {
      if (!map) return;
      map.getCanvas().style.cursor = '';
      obstaclePopup.remove();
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

    map?.addSource('garden-draft-points', { type: 'geojson', data: draftPointsFeatureCollection() });
    map?.addLayer({
      id: 'garden-draft-points-outer',
      type: 'circle',
      source: 'garden-draft-points',
      paint: {
        'circle-color': '#ffffff',
        'circle-radius': 7,
        'circle-stroke-color': '#166534',
        'circle-stroke-width': 2,
      },
    });
    map?.addLayer({
      id: 'garden-draft-points-inner',
      type: 'circle',
      source: 'garden-draft-points',
      paint: {
        'circle-color': '#16a34a',
        'circle-radius': 3.5,
      },
    });
    map?.on('click', 'garden-draft-points-inner', onDraftPointLayerClick);
    map?.on('click', 'garden-draft-points-outer', onDraftPointLayerClick);

    // Attach pointer events directly to the canvas for reliable tap/click point entry.
    const canvas = map?.getCanvas();
    if (canvas) {
      canvas.addEventListener('pointerdown', onCanvasPointerDown, { passive: false });
      canvas.addEventListener('pointermove', onCanvasPointerMove, { passive: false });
      canvas.addEventListener('pointerup', onCanvasPointerUp, { passive: false });
      canvas.addEventListener('pointercancel', onCanvasPointerCancel, { passive: false });
    }

    // If drawing mode was enabled before map load, ensure handlers are disabled now.
    setMapInteractivity(!store.drawingMode);
    updateSources();
  });

  store.simulate();
});

onUnmounted(() => {
  map?.off('click', 'garden-draft-points-inner', onDraftPointLayerClick);
  map?.off('click', 'garden-draft-points-outer', onDraftPointLayerClick);
  const canvas = map?.getCanvas();
  if (canvas) {
    canvas.removeEventListener('pointerdown', onCanvasPointerDown, false);
    canvas.removeEventListener('pointermove', onCanvasPointerMove, false);
    canvas.removeEventListener('pointerup', onCanvasPointerUp, false);
    canvas.removeEventListener('pointercancel', onCanvasPointerCancel, false);
  }
  resetDrawingState();
});

watch(() => store.drawingMode, (active) => {
  resetDrawingState();
  if (!active) {
    selectedDraftPointIndex.value = null;
    isPointsWidgetOpen.value = true;
  }
  setMapInteractivity(!active);
});

watch(() => store.draftPolygon.length, () => {
  const index = selectedDraftPointIndex.value;
  if (index === null) return;
  if (index < 0 || index >= store.draftPolygon.length) {
    selectedDraftPointIndex.value = null;
  }
});


watch(() => store.cells, updateSources, { deep: true });
watch(() => store.gardenPolygon, updateSources, { deep: true });
watch(() => store.draftPolygon, updateSources, { deep: true });
watch(() => store.obstacles, updateSources, { deep: true });
watch(() => store.currentTimeIndex, updateSources);
</script>

<template>
  <div class="map-shell">
    <div id="map" :class="['map', { 'map-drawing': store.drawingMode }]"></div>
    <details v-if="store.drawingMode && store.draftPolygon.length" class="map-points-widget" :open="isPointsWidgetOpen">
      <summary @click.prevent="isPointsWidgetOpen = !isPointsWidgetOpen">
        Points du trace ({{ store.draftPolygon.length }})
      </summary>
      <div class="map-points-list">
        <div
          v-for="(point, index) in store.draftPolygon"
          :key="index"
          class="map-points-item"
          :class="{ active: selectedDraftPointIndex === index, dragging: draggedDraftPointIndex === index }"
          @click="selectDraftPoint(index)"
          @dragover="onDraftPointDragOver"
          @drop="onDraftPointDrop(index, $event)"
        >
          <button
            type="button"
            class="map-points-item-handle"
            title="Reordonner le point"
            draggable="true"
            @dragstart="onDraftPointDragStart(index, $event)"
            @dragend="onDraftPointDragEnd"
            @click.stop
          >
            ≡
          </button>
          <div class="map-points-item-main">
            <span class="map-points-item-index">#{{ index + 1 }}</span>
            <span class="map-points-item-coords">{{ point.lng.toFixed(6) }}, {{ point.lat.toFixed(6) }}</span>
          </div>
          <button
            type="button"
            class="map-points-item-remove"
            title="Supprimer ce point"
            @click.stop="removeDraftPoint(index)"
          >
            X
          </button>
        </div>
      </div>
      <div v-if="selectedDraftPoint" class="map-points-editor">
        <label>
          Lon
          <input
            type="number"
            step="0.000001"
            :value="selectedDraftPoint.lng"
            @input="updateSelectedDraftPointCoordinate('lng', ($event.target as HTMLInputElement).value)"
          >
        </label>
        <label>
          Lat
          <input
            type="number"
            step="0.000001"
            :value="selectedDraftPoint.lat"
            @input="updateSelectedDraftPointCoordinate('lat', ($event.target as HTMLInputElement).value)"
          >
        </label>
      </div>
    </details>
    <details class="map-legend" open>
      <summary>Legende hex</summary>
      <p class="note">Vue journée (agrégée)</p>
      <p><span class="swatch full-sun"></span> Plein soleil · 6h+ · #f59e0b</p>
      <p><span class="swatch partial-sun"></span> Mi-soleil · 4h–6h · #facc15</p>
      <p><span class="swatch partial-shade"></span> Mi-ombre · 2h–4h · #84cc16</p>
      <p><span class="swatch shade"></span> Ombre · moins de 2h · #0ea5e9</p>
      <p class="note">Vue horaire: orange = ensoleillé maintenant, bleu = ombre ou nuit.</p>
    </details>
    <div v-if="store.drawingMode" class="map-drawing-controls">
      <button type="button" class="secondary" @click="store.removeLastDraftPoint">
        Retirer dernier point
      </button>
      <button type="button" @click="store.commitDraftPolygon" :disabled="!store.hasValidDraftPolygon">
        Terminer
      </button>
      <button type="button" class="secondary" @click="store.cancelDrawingPolygon">
        Annuler
      </button>
      <span class="map-drawing-count">{{ store.draftPolygon.length }} point(s)</span>
    </div>
  </div>
</template>
