# SoleilPotager Vision

SoleilPotager is an open-source web application for community gardeners.

The goal is to help non-technical gardening members understand sunlight exposure across a shared garden space.

## Core idea

Users can draw or select a garden area on a map, then generate an estimated daily sunlight map.

The app should support:

- drawing a garden boundary;
- generating hexagonal cells over the selected area;
- estimating sunlight exposure per cell;
- showing daily and seasonal sunlight heat maps;
- estimating shadows from nearby buildings;
- allowing users to manually add trees, fences, sheds, pergolas, and other obstacles;
- recommending suitable crops based on sunlight exposure.

## Design principles

- Open-source first.
- Avoid vendor lock-in.
- Prefer OpenStreetMap / MapLibre over Google Maps.
- Prefer explainable approximations over black-box precision.
- Keep the interface usable by non-technical gardeners.
- Always show confidence levels for calculated results.
- Support manual correction from real-world observations.

## Technical direction

Frontend:

- Vue 3
- TypeScript
- Vite
- Pinia

Mapping:

- MapLibre GL JS
- OpenStreetMap tiles

Geospatial:

- Turf.js
- H3 hexagonal grid

Solar calculation:

- SunCalc

Shadow simulation:

- Estimate sun position by date/time.
- Estimate building heights from OpenStreetMap tags.
- Project approximate shadows on the ground.
- Intersect shadows with garden hex cells.
- Accumulate sunlight minutes per cell.

## MVP goal

The first working MVP should let a user:

1. open a map;
2. draw a garden boundary;
    - We should be able to trace the boundry with our finger;
3. generate hexagonal cells;
4. select a date;
5. simulate sunlight exposure;
6. display a heat map;
7. show basic crop recommendations.

## Important limitation

The app does not need to be scientifically perfect.

It should be useful enough to help gardeners make better decisions.
