<script setup lang="ts">
import { onMounted, watch } from 'vue';
import maplibregl, { type GeoJSONSource, type Map } from 'maplibre-gl';
import type { FeatureCollection, Polygon } from 'geojson';
import { useGardenStore } from '../stores/gardenStore';
import { closeRing } from '../utils/geo';

const store = useGardenStore();
let map: Map | null = null;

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
  return {
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [closeRing(store.gardenPolygon)] },
    }],
  };
}

function updateSources(): void {
  if (!map) return;
  const hexSource = map.getSource('hex-cells') as GeoJSONSource | undefined;
  const gardenSource = map.getSource('garden') as GeoJSONSource | undefined;
  hexSource?.setData(hexFeatureCollection());
  gardenSource?.setData(gardenFeatureCollection());
}

onMounted(() => {
  const center = store.gardenPolygon[0] ?? { lat: 45.5277, lng: -73.5916 };
  map = new maplibregl.Map({
    container: 'map',
    style: 'https://demotiles.maplibre.org/style.json',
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

    updateSources();
  });

  store.simulate();
});

watch(() => store.cells, updateSources, { deep: true });
</script>

<template>
  <div id="map" class="map"></div>
</template>
