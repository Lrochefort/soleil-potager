<script setup lang="ts">
import AppHeader from './components/AppHeader.vue';
import ControlPanel from './components/ControlPanel.vue';
import SunMap from './components/SunMap.vue';
</script>

<template>
  <AppHeader />
  <main class="layout">
    <ControlPanel />
    <SunMap />
  </main>
</template>
