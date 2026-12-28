"use client";

import React, { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ArrowUpRight, Globe2, Mountain, Building2, Pause, Play, Maximize, Minimize, Volume2, VolumeX, Sun, Sunset, Plane, Network, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/lib/language-context";
import { EARTH_PRESETS, type EarthPreset } from "@/lib/earth-presets";
import ui from "./earth.module.css";
import { SkySoundEngine } from "@/world/audio";

// Both raster sources share MapLibre's FIFO image queue. The initial satellite
// sweep can fill it before any elevation requests are issued. Split just this
// burst, leaving the actual downloads, cancellation and LOD to MapLibre.
function firstTileBatch() {
  const capacity = maplibregl.getMaxParallelImageRequests();
  let images = Math.ceil(capacity / 2);
  let heights = capacity - images;
  let released = false;
  let nextTurn: Promise<void> | undefined;
  return (url: string) => {
    if (released) return;
    const imagery = url.startsWith("https://server.arcgisonline.com/");
    if (!imagery && !url.startsWith("https://tiles.mapterhorn.com/")) return;
    nextTurn ??= new Promise<void>(resolve => setTimeout(() => {
      released = true;
      resolve();
    }, 0));
    if ((imagery ? images-- : heights--) <= 0) return nextTurn.then(() => ({ url }));
  };
}

interface True3DWorldGameProps {
  onToggleSpecs?: () => void;
}

type AtmosphereTheme = "day" | "golden";

const SKY_THEMES: Record<AtmosphereTheme, maplibregl.SkySpecification> = {
  day: {
    "sky-color": "#4281b8",
    "sky-horizon-blend": 0.58,
    "horizon-color": "#d6e5eb",
    "horizon-fog-blend": 0.9,
    "fog-color": "#a7c3de",
    "fog-ground-blend": 0.40,
    "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.46, 4, 0.55, 7, 0],
  },
  golden: {
    "sky-color": "#536f92",
    "sky-horizon-blend": 0.68,
    "horizon-color": "#f3d3af",
    "horizon-fog-blend": 0.88,
    "fog-color": "#c4b5a9",
    "fog-ground-blend": 0.44,
    "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.46, 4, 0.55, 7, 0],
  },
};

const LIGHT_THEMES: Record<AtmosphereTheme, maplibregl.LightSpecification> = {
  day: {
    anchor: "map",
    color: "#fff7ea",
    intensity: 0.48,
    position: [1.5, 310, 48],
  },
  golden: {
    anchor: "map",
    color: "#ffba75",
    intensity: 0.68,
    position: [1.65, 250, 16],
  },
};

// Coastal presets have incomplete z13/14 DEM coverage. Keep mountain detail
// separate from the lower-resolution terrain below the city extrusions.
function dem(id: string) {
  return EARTH_PRESETS.find(p => p.id === id)?.city ? "coastalDem" : "terrainDem";
}

const FLIGHTS = EARTH_PRESETS.filter(preset => !preset.isOrbit);
const PILOT_PITCH = 78;
const RAD = Math.PI / 180;

// MapLibre's center is a point ahead of the pilot. Recover the eye in Mercator
// units so turning doesn't orbit that point or follow its changing DEM height.
function pilotEye(map: maplibregl.Map) {
  const center = maplibregl.MercatorCoordinate.fromLngLat(map.getCenter());
  const focal = map.getContainer().clientHeight / (2 * Math.tan(map.getVerticalFieldOfView() * RAD / 2));
  const distance = focal / (512 * 2 ** map.getZoom());
  const pitch = map.getPitch() * RAD;
  const bearing = map.getBearing() * RAD;
  const height = distance * Math.cos(pitch) / center.meterInMercatorCoordinateUnits();
  const eye = new maplibregl.MercatorCoordinate(
    center.x - distance * Math.sin(pitch) * Math.sin(bearing),
    center.y + distance * Math.sin(pitch) * Math.cos(bearing),
  );
  return { eye, focal, height, altitude: map.getCenterElevation() + height };
}

// 将 0..360 航向角格式化为方位字母
function headingToCardinal(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const normalized = ((deg % 360) + 360) % 360;
  return dirs[Math.round(normalized / 45) % 8];
}

function orbitZoom(host: HTMLElement) {
  const diameter = Math.min(host.clientWidth * (host.clientWidth < 760 ? 0.9 : 0.53), host.clientHeight * 0.71);
  return EARTH_PRESETS[0].zoom + Math.log2(Math.max(1, diameter) / 685);
}

export default function True3DWorldGame({ onToggleSpecs }: True3DWorldGameProps) {
  const { lang } = useLanguage();
  const t = (en: string, zh: string) => lang === "en" ? en : zh;
  const containerRef = useRef<HTMLDivElement>(null);
  const mapHostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const soundRef = useRef<SkySoundEngine | null>(null);

  const [activeId, setActiveId] = useState<string>("globe");
  const activeIdRef = useRef<string>("globe");
  useEffect(() => {
    activeIdRef.current = activeId;
  }, [activeId]);

  const [atmosphere, setAtmosphere] = useState<AtmosphereTheme>("day");
  const [ready, setReady] = useState(false);
  const [renderError, setRenderError] = useState(false);

  // 巡航模式 vs 自由驾驶模式（FPS 物理惯性移动）
  const [isCinematic, setIsCinematic] = useState(true);
  const isCinematicRef = useRef(true);
  useEffect(() => {
    isCinematicRef.current = isCinematic;
  }, [isCinematic]);

  const [isPilotMode, setIsPilotMode] = useState(false);
  const isPilotModeRef = useRef(false);
  useEffect(() => {
    isPilotModeRef.current = isPilotMode;
  }, [isPilotMode]);

  useEffect(() => {
    if (!ready) return;
    // Only rewrite the Earth viewer URL. A late replaceState must not
    // put ?flight= back onto / after the visitor leaves this page.
    if (!window.location.pathname.replace(/\/$/, "").endsWith("/earth")) return;
    const route = new URL(window.location.href);
    if (isPilotMode && activeId !== "globe") {
      route.searchParams.set("flight", activeId);
      route.hash = "";
    } else {
      route.searchParams.delete("flight");
      if (!route.hash) route.hash = "hero-3d-world";
    }
    if (route.href !== window.location.href) window.history.replaceState(window.history.state, "", route);
  }, [activeId, isPilotMode, ready]);

  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [telemetry, setTelemetry] = useState<{
    lat: string; lon: string; zoom: number; groundElev: number | null;
    speedKmh: number; heading: number;
  } | null>(null);
  const [minimal, setMinimal] = useState(false);
  const [layerChoices, setLayerChoices] = useState<Record<string, boolean>>({});
  const [buildingError, setBuildingError] = useState(false);
  const [terrainError, setTerrainError] = useState(false);
  const [imageryError, setImageryError] = useState(false);

  useEffect(() => {
    const host = mapHostRef.current;
    if (!host) return;

    let map: maplibregl.Map;
    try {
      // 指定静态托管的独立 Worker，兼容 Next.js 静态导出与 Cloudflare 边缘部署
      maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.js");
      const target = new URLSearchParams(window.location.search).get("flight");
      const initial = EARTH_PRESETS.find(p => p.id === target) ?? EARTH_PRESETS[0];
      if (!initial.isOrbit) {
        isCinematicRef.current = false;
        isPilotModeRef.current = true;
        activeIdRef.current = initial.id;
        queueMicrotask(() => {
          setActiveId(initial.id);
          setIsCinematic(false);
          setIsPilotMode(true);
        });
      }
      map = new maplibregl.Map({
        container: host,
        transformRequest: initial.isOrbit ? undefined : firstTileBatch(),
        center: initial.center,
        zoom: initial.isOrbit ? orbitZoom(host) : initial.zoom,
        dragPan: Boolean(initial.isOrbit),
        canvasContextAttributes: { antialias: true },
        keyboard: false,
        pitch: initial.pitch,
        bearing: initial.bearing,
        maxPitch: 83,
        attributionControl: false,
        style: {
          version: 8,
          projection: {
            type: "globe",
          },
          terrain: initial.isOrbit ? undefined : { source: dem(initial.id), exaggeration: 1 },
          light: LIGHT_THEMES.day,
          sources: {
            satellite: {
              type: "raster",
              tiles: [
                "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
              ],
              tileSize: 256,
              maxzoom: 18,
              attribution: "Esri World Imagery",
            },
            terrainDem: {
              type: "raster-dem",
              tiles: [
                "https://tiles.mapterhorn.com/{z}/{x}/{y}.webp",
              ],
              encoding: "terrarium",
              tileSize: 512,
              maxzoom: 14,
            },
            coastalDem: {
              type: "raster-dem",
              tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"],
              encoding: "terrarium",
              tileSize: 512,
              maxzoom: 12,
            },
            relief: {
              type: "raster-dem",
              tiles: ["https://tiles.mapterhorn.com/{z}/{x}/{y}.webp"],
              encoding: "terrarium",
              tileSize: 512,
              maxzoom: 13,
            },
            openmaptiles: {
              type: "vector",
              url: "https://tiles.openfreemap.org/planet",
            },
          },
          sky: SKY_THEMES.day,
          layers: [
            {
              id: "satellite-layer",
              type: "raster",
              source: "satellite",
              minzoom: 0,
              maxzoom: 22,
              paint: {
                "raster-contrast": ["interpolate", ["linear"], ["zoom"], 2, 0.12, 9, 0.03],
                "raster-saturation": -0.025,
                "raster-brightness-max": 0.94,
              },
            },
            {
              id: "alpine-relief",
              layout: { visibility: initial.city ? "none" : "visible" },
              type: "hillshade",
              source: "relief",
              minzoom: 9,
              paint: {
                "hillshade-illumination-anchor": "map",
                "hillshade-illumination-direction": 315,
                "hillshade-exaggeration": 0.30,
                "hillshade-shadow-color": "rgba(19,42,73,0.76)",
                "hillshade-accent-color": "rgba(28,46,62,0.32)",
                "hillshade-highlight-color": "rgba(255,246,221,0.30)",
              },
            },
            {
              id: "real-3d-buildings",
              layout: { visibility: initial.city ? "visible" : "none" },
              filter: ["all", ["!=", ["get", "hide_3d"], true], [">", ["to-number", ["get", "render_height"], 0], ["step", ["zoom"], 20, 15, 15, 16, 0]]],
              type: "fill-extrusion",
              source: "openmaptiles",
              "source-layer": "building",
              // The z13 tiles contain merged footprints without heights.
              minzoom: 14,
              paint: {
                "fill-extrusion-color": [
                  "interpolate",
                  ["linear"],
                  ["to-number", ["get", "render_height"], 0],
                  0,
                  "#7f8a96",
                  40,
                  "#9eaab8",
                  120,
                  "#c3d0de",
                  260,
                  "#e6eff8",
                ],
                "fill-extrusion-height": ["to-number", ["get", "render_height"], 0],
                "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
                "fill-extrusion-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0.32, 15, 0.78, 17, 0.88],
                "fill-extrusion-vertical-gradient": true,
              },
            },
          ],

        },
      });
    } catch {
      queueMicrotask(() => setRenderError(true));
      return;
    }

    mapRef.current = map;
    const sound = new SkySoundEngine();
    soundRef.current = sound;

    const syncFullscreen = () => setIsFullscreen(document.fullscreenElement === containerRef.current);
    document.addEventListener("fullscreenchange", syncFullscreen);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) queueMicrotask(() => setIsCinematic(false));
    map.on("error", (event) => {
      if ("sourceId" in event && event.sourceId === "openmaptiles") setBuildingError(true);
      if ("sourceId" in event && event.sourceId === "satellite") setImageryError(true);
      if ("sourceId" in event && event.sourceId === dem(activeIdRef.current)) setTerrainError(true);
    });
    map.on("sourcedata", (event) => {
      if (event.sourceId === "openmaptiles" && event.tile?.state === "loaded") setBuildingError(false);
      if (event.sourceId === dem(activeIdRef.current) && event.tile?.state === "loaded") setTerrainError(false);
      if (event.sourceId === "satellite" && event.tile?.state === "loaded") {
        setImageryError(false);
        setReady(true);
      }
    });
    // Apply before the first tile pass, including direct ?flight= entries. At 78°
    // pitch, let the horizon use coarser tiles so nearby slopes keep detail
    // within the same 2:1 high-pitch tile budget. Leave both DEM sources alone.
    map.on("style.load", () => {
      map.setSourceTileLodParams(8, 2, "satellite");
    });
    map.on("load", () => setReady(true));
    // Only request a DEM near the surface. A 1:1 vertical scale also keeps elevation readings in metres.
    map.on("zoom", () => {
      if (!map.getSource("terrainDem")) return;
      if (map.getZoom() >= 9 && !map.getTerrain()) map.setTerrain({ source: dem(activeIdRef.current), exaggeration: 1 });
      if (map.getZoom() < 8 && map.getTerrain()) map.setTerrain(null);
    });
    map.on("resize", () => {
      if (activeIdRef.current === "globe" && map.getZoom() < 3 && !map.isMoving()) map.setZoom(orbitZoom(host));
    });

    // 自由驾驶模式下，左键拖拽直接自由环顾 360° 视角（像真游戏视角转动）
    let isLooking = false;
    let lookYaw = 0;
    let lookPitch = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!isPilotModeRef.current || e.button !== 0 || map.isMoving()) return;
      isLooking = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isLooking || !isPilotModeRef.current) return;
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      lookYaw -= dx * 0.18;
      lookPitch -= dy * 0.15;
    };
    const onPointerUp = () => {
      isLooking = false;
    };

    host.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    const stopAutoOnInteract = () => {
      if (isCinematicRef.current) {
        setIsCinematic(false);
      }
    };
    map.on("dragstart", stopAutoOnInteract);
    map.on("wheel", stopAutoOnInteract);

    // 物理惯性速度状态
    const physics = {
      velForward: 0, // 前后速度 (米/秒)
      velRight: 0, // 左右横向速度 (米/秒)
      velUp: 0, // 升降速度 (米/秒)
      velYaw: 0, // Q/E 键盘旋转速度 (度/秒)
    };

    const resetMotion = () => {
      physics.velForward = physics.velRight = physics.velUp = physics.velYaw = 0;
      lookYaw = lookPitch = 0;
      isLooking = false;
    };
    map.on("movestart", (event) => {
      if (!("pilotStep" in event)) resetMotion();
      if (host.ariaBusy !== "true") host.ariaBusy = "true";
    });
    map.on("idle", () => { host.ariaBusy = "false"; });
    const keys: Record<string, boolean> = {};
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || host.getBoundingClientRect().bottom < 100) return;
      if (e.key === "Escape") setMinimal(false);
      if (e.key === " " && e.target instanceof HTMLButtonElement) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        e.preventDefault();
      }
      keys[k] = true;

      if (k === "c" && !e.repeat && !isPilotModeRef.current) {
        setIsCinematic((v) => !v);
      } else if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
        if (isCinematicRef.current) setIsCinematic(false);
        if (!isPilotModeRef.current && map.getZoom() >= 10) {
          setIsPilotMode(true);
          map.getCanvas().focus({ preventScroll: true });
          map.dragPan.disable();
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      delete keys[e.key.toLowerCase()];
    };
    const onBlur = () => {
      for (const k of Object.keys(keys)) delete keys[k];
      resetMotion();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    let animId = 0;
    let lastTime = performance.now();
    let sampleTime = 0;

    const tick = (now: number) => {
      animId = requestAnimationFrame(tick);
      const elapsed = (now - lastTime) / 1000;
      const dt = Math.max(0, Math.min(elapsed, 0.08));
      lastTime = now;

      const currentZoom = map.getZoom();
      const center = map.getCenter();
      const bearing = map.getBearing();

      if (!isPilotModeRef.current || map.isMoving()) {
        resetMotion();
      }
      if (isCinematicRef.current && map.isStyleLoaded() && !map.isMoving()) {
        if (activeIdRef.current === "globe" || currentZoom < 4.5) {
          map.setCenter([center.lng + dt * 2.2, center.lat]);
        } else {
          map.setBearing(bearing + dt * 4.8);
        }
      } else if (!map.isMoving() && isPilotModeRef.current) {
        const { eye, focal, height, altitude } = pilotEye(map);
        const ground = map.queryTerrainElevation(eye.toLngLat()) ?? 0;
        const clearance = altitude - ground;
        const baseMaxSpeed = Math.max(10, Math.min(105, clearance * 0.12));
        const maxSpeed = keys.shift ? baseMaxSpeed * 2 : baseMaxSpeed;
        const forward = Number(!!(keys.w || keys.arrowup)) - Number(!!(keys.s || keys.arrowdown));
        const right = Number(!!(keys.d || keys.arrowright)) - Number(!!(keys.a || keys.arrowleft));
        const speed = maxSpeed / Math.max(1, Math.hypot(forward, right));
        const climb = (Number(!!keys[" "]) - Number(!!keys.f)) * Math.min(45, baseMaxSpeed * 0.6);
        const yaw = (Number(!!keys.e) - Number(!!keys.q)) * 38;

        // Ease toward the requested velocity, including reversals and releasing Shift.
        const ease = (value: number, target: number, rate: number) => {
          const next = target + (value - target) * Math.exp(-rate * dt);
          return Math.abs(next) < 0.05 ? 0 : next;
        };
        physics.velForward = ease(physics.velForward, forward * speed, 4);
        physics.velRight = ease(physics.velRight, right * speed, 4);
        physics.velUp = ease(physics.velUp, climb, 5);
        physics.velYaw = ease(physics.velYaw, yaw, 7);

        if (physics.velForward || physics.velRight || physics.velYaw || physics.velUp || lookYaw || lookPitch) {
          const blend = 1 - Math.exp(-18 * dt);
          const nextBearing = bearing + physics.velYaw * dt + lookYaw * blend;
          const pitch = Math.max(12, Math.min(83, map.getPitch() + lookPitch * blend));
          lookYaw = ease(lookYaw, 0, 18);
          lookPitch = ease(lookPitch, 0, 18);
          const rad = (bearing + nextBearing) * RAD / 2;
          const step = eye.meterInMercatorCoordinateUnits() * dt;
          eye.x += (physics.velForward * Math.sin(rad) + physics.velRight * Math.cos(rad)) * step;
          eye.y -= (physics.velForward * Math.cos(rad) - physics.velRight * Math.sin(rad)) * step;

          // Change altitude in metres, not zoom levels. Reconstruct the target
          // from the moved eye and apply all inputs in one camera update per frame.
          const rise = Math.max(35 - clearance, physics.velUp * dt);
          const scale = (height / Math.max(35, height + rise)) * Math.cos(pitch * RAD) / Math.cos(map.getPitch() * RAD);
          const zoom = Math.max(9, Math.min(17.6, currentZoom + Math.log2(scale)));
          const distance = focal / (512 * 2 ** zoom);
          const ahead = distance * Math.sin(pitch * RAD);
          const target = new maplibregl.MercatorCoordinate(
            eye.x + ahead * Math.sin(nextBearing * RAD),
            eye.y - ahead * Math.cos(nextBearing * RAD),
          );
          const elevation = altitude + rise - distance * Math.cos(pitch * RAD) / target.meterInMercatorCoordinateUnits();
          // Don't lock in a temporary sea-level target while the first DEM is in flight.
          if (map.getCenterClampedToGround() && (map.getCenterElevation() !== 0 || map.isSourceLoaded(dem(activeIdRef.current)))) {
            map.setCenterClampedToGround(false);
          }
          map.jumpTo({ center: target.toLngLat().wrap(), elevation, zoom, bearing: nextBearing, pitch }, { pilotStep: true });
        }

        const speedNorm = Math.min(
          1.0,
          Math.hypot(physics.velForward, physics.velRight) / Math.max(30, baseMaxSpeed * 1.6)
        );
        sound.updateFlightSpeed(0.12 + speedNorm * 0.88);
      }

      // 实时刷新航空遥测仪表
      sampleTime += elapsed;
      if (sampleTime >= 0.25) {
        sampleTime = 0;
        const c = isPilotModeRef.current && map.getZoom() >= 9 ? pilotEye(map).eye.toLngLat().wrap() : map.getCenter().wrap();
        const z = map.getZoom();
        const sample = map.terrain?.getElevationAndDEMStateForLngLat(c, Math.max(0, Math.floor(z)));
        const elev = sample?.demState === "loaded" ? sample.elevation : null;
        const speedMps = Math.hypot(physics.velForward, physics.velRight);
        const hdg = Math.round(((map.getBearing() % 360) + 360) % 360);
        setTelemetry({
          lat: `${Math.abs(c.lat).toFixed(3)}°${c.lat >= 0 ? "N" : "S"}`,
          lon: `${Math.abs(c.lng).toFixed(3)}°${c.lng >= 0 ? "E" : "W"}`,
          zoom: z,
          groundElev: elev === null ? null : Math.round(elev),
          speedKmh: Math.round(speedMps * 3.6),
          heading: hdg,
        });
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(animId);
      host.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("fullscreenchange", syncFullscreen);
      sound.dispose();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const currentPreset = EARTH_PRESETS.find((p) => p.id === activeId) ?? EARTH_PRESETS[0];

  const buildings = layerChoices[activeId] ?? Boolean(currentPreset.city);
  useEffect(() => {
    const map = mapRef.current;
    if (ready && map?.getLayer("real-3d-buildings")) {
      map.setLayoutProperty("real-3d-buildings", "visibility", buildings ? "visible" : "none");
    }
  }, [ready, buildings]);

  const flyToPreset = (preset: EarthPreset) => {
    const map = mapRef.current;
    if (!map) return;

    activeIdRef.current = preset.id;
    setActiveId(preset.id);
    setTerrainError(false);
    map.setLayoutProperty("alpine-relief", "visibility", preset.city ? "none" : "visible");
    if (!preset.isOrbit && map.getTerrain() && map.getTerrain()?.source !== dem(preset.id)) {
      map.setTerrain({ source: dem(preset.id), exaggeration: 1 });
    }
    map.setCenterClampedToGround(true);
    if (preset.isOrbit) {
      setIsPilotMode(false);
      map.dragPan.enable();
      setIsCinematic(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } else {
      map.getCanvas().focus({ preventScroll: true });
      setIsCinematic(false);
      setIsPilotMode(true);
      map.dragPan.disable();
    }

    // Switching continents via flyTo would fetch tiles across the intervening ocean.
    const switchRegion = !preset.isOrbit && map.getZoom() >= 8 && map.getCenter().distanceTo(maplibregl.LngLat.convert(preset.center)) > 100000;
    const camera = {
      center: preset.center,
      zoom: preset.isOrbit ? orbitZoom(map.getContainer()) : preset.zoom,
      pitch: preset.pitch,
      bearing: preset.bearing,
    };
    if (switchRegion) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: preset.isOrbit ? 2200 : 2500 });
  };

  // 一键进入 / 退出真实第一人称自由驾驶漫游
  const togglePilotMode = () => {
    const map = mapRef.current;
    if (!map) return;

    if (isPilotMode) {
      map.setCenterClampedToGround(true);
      setIsPilotMode(false);
      map.dragPan.enable();
      return;
    }

    if (map.getZoom() < 10) {
      flyToPreset(currentPreset);
      return;
    }

    setIsCinematic(false);
    setIsPilotMode(true);
    map.getCanvas().focus({ preventScroll: true });
    map.dragPan.disable();
    if (map.getPitch() < PILOT_PITCH) map.easeTo({ pitch: PILOT_PITCH, duration: 650 });
  };

  const toggleAtmosphere = () => {
    const next: AtmosphereTheme = atmosphere === "day" ? "golden" : "day";
    setAtmosphere(next);
    mapRef.current?.setSky(SKY_THEMES[next]);
    mapRef.current?.setLight(LIGHT_THEMES[next]);
    mapRef.current?.setPaintProperty("alpine-relief", "hillshade-illumination-direction", next === "day" ? 315 : 255);
    mapRef.current?.setPaintProperty("alpine-relief", "hillshade-exaggeration", next === "day" ? 0.30 : 0.46);
  };

  const toggleSound = () => {
    const next = !isMuted;
    setIsMuted(next);
    soundRef.current?.setMuted(next);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(() => {});

    } else {
      document.exitFullscreen().catch(() => {});

    }
  };

  if (renderError) {
    return (
      <div role="alert" className="mx-auto max-w-xl px-8 pt-36 pb-20 text-center text-white">
        {t("3D terrain needs WebGL. You can still view the astronaut photos on the homepage.",
          "三维地形需要 WebGL。你仍然可以在首页查看空间站实拍。")}
      </div>
    );
  }

  const overview = currentPreset.isOrbit && !isPilotMode;
  const destinations = (
    <nav hidden={minimal} className={overview ? ui.launch : ui.dock} aria-label={t("Destinations", "目的地")}>
      {(overview ? FLIGHTS : EARTH_PRESETS).map((preset) => {
        const primary = overview && preset === FLIGHTS[0];
        const city = preset.city;
        const Icon = primary ? Plane : preset.isOrbit ? Globe2 : city ? Building2 : Mountain;
        const name = t(preset.english, preset.label);
        return (
          <button
            key={preset.id}
            disabled={!ready}
            aria-label={overview && !primary ? t(`Fly over ${name}`, `飞越${name}`) : undefined}
            aria-pressed={overview ? undefined : activeId === preset.id}
            onClick={() => flyToPreset(preset)}
          >
            <Icon size={17} aria-hidden />
            {primary ? `${t("Free flight", "自由驾驶")} · ${name}` : name}
            {overview && !primary && <ArrowUpRight size={15} aria-hidden />}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div
      ref={containerRef}
      className={`relative ${ui.overview} w-full overflow-hidden select-none bg-[#030712] font-sans ${
        isPilotMode ? "cursor-crosshair" : "cursor-grab"
      }`}
      style={{
        backgroundImage:
          "radial-gradient(circle at 50% 45%, rgba(28, 78, 155, 0.28) 0%, rgba(5, 10, 22, 0.96) 62%, #02050c 100%)",
      }}
    >
      {/* 深空星点底纹 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 14% 22%, rgba(255,255,255,0.8), transparent), radial-gradient(1px 1px at 28% 76%, rgba(190,220,255,0.7), transparent), radial-gradient(1.5px 1.5px at 78% 18%, rgba(255,255,255,0.85), transparent), radial-gradient(1px 1px at 86% 64%, rgba(210,235,255,0.65), transparent), radial-gradient(1px 1px at 62% 84%, rgba(255,255,255,0.6), transparent), radial-gradient(1.2px 1.2px at 42% 14%, rgba(255,255,255,0.7), transparent)",
        }}
      />

      {/* MapLibre GL v6 3D 真实地球画布 */}
      <div ref={mapHostRef} className={`relative z-10 h-full w-full ${currentPreset.isOrbit && (telemetry?.zoom ?? 0) < 3 ? ui.orbit : ""}`} />

      {/* 顶/底轻暗角渐晕 */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-[#030712]/75 via-[#030712]/25 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#030712]/85 via-[#030712]/35 to-transparent"
      />

      {/* 自由驾驶模式：顶部航空方向罗盘 + 屏幕中央极简微准星 */}
      {!minimal && isPilotMode && telemetry && (
        <div aria-label="Flight Compass" className={ui.compass}>
          <strong>{String(telemetry.heading).padStart(3, "0")}° {headingToCardinal(telemetry.heading)}</strong>
          <span>{telemetry.speedKmh} km/h</span>
          {telemetry.groundElev === null && !terrainError && <span>{t("Loading terrain…", "正在载入地形…")}</span>}
          {telemetry.groundElev !== null && <span>{t("Terrain", "地面")} {telemetry.groundElev.toLocaleString(lang === "en" ? "en-US" : "zh-CN")} m</span>}
        </div>
      )}
      <div className={`${ui.info} ${overview ? ui.intro : ui.local}`} hidden={minimal}>
        <div role="status" className={ui.mode}>
          {terrainError && !currentPreset.isOrbit ? t("Terrain unavailable", "地形暂不可用") : imageryError ? t("Imagery unavailable", "影像不可用") : !ready ? t("Loading imagery…", "正在载入影像…") :
            isPilotMode ? `${t("Pilot", "自由驾驶")} · ${t(currentPreset.english, currentPreset.label)}` :
            currentPreset.isOrbit ? t("Orbital view", "轨道卫星全景") : t("Terrain view", "地形视角")}
        </div>
        {buildings && <div className={ui.layer} role="status">{buildingError ? t("Buildings unavailable", "建筑数据暂不可用") :
          (telemetry?.zoom ?? currentPreset.zoom) < 14 ? t("Zoom in for buildings", "放大后显示建筑") : t("Estimated building heights", "建筑高度为估算值")}</div>}
        {!isPilotMode && <h1>{t(currentPreset.english, currentPreset.label)}</h1>}
        <div className={ui.coords} aria-label="Camera coordinates">
          {telemetry && <>{telemetry.lat}　{telemetry.lon}</>}
        </div>
        {overview ? (
          <p>{t("Satellite imagery & terrain", "卫星影像与地形数据")}</p>
        ) : (
          <button className={ui.pilot} onClick={togglePilotMode} disabled={!ready}>
            <Plane size={17} />{isPilotMode ? t("Exit flight", "退出驾驶") : t("Free flight", "自由驾驶")}
          </button>
        )}
        <p>{isPilotMode ? t("WASD move · Q/E turn · Space/F up/down", "WASD 移动 · Q/E 转向 · 空格/F 升降") : t("Drag to move · Scroll to zoom", "拖动平移 · 滚轮缩放")}</p>
        {overview && destinations}
      </div>
      <div className={ui.tools}>
        <button title={minimal ? t("Show controls", "显示控件") : t("Hide controls", "隐藏控件")} onClick={() => setMinimal(v => !v)}>{minimal ? <Eye/> : <EyeOff/>}</button>
        {!minimal && <>
        {!currentPreset.isOrbit && <button disabled={!ready} aria-pressed={buildings} title={t("Estimated building outlines", "估算建筑轮廓")} onClick={() => {
          setLayerChoices(choices => ({ ...choices, [activeId]: !buildings }));
        }}><Building2/></button>}
        {!isPilotMode && <button title={isCinematic ? t("Pause orbit", "暂停巡航") : t("Resume orbit", "继续巡航")} onClick={() => setIsCinematic(v => !v)}>
          {isCinematic ? <Pause/> : <Play/>}
        </button>}
        <button disabled={!ready} title={atmosphere === "day" ? t("Daylight", "晴空") : t("Sunset", "日落")} onClick={toggleAtmosphere}>{atmosphere === "day" ? <Sun/> : <Sunset/>}</button>
        <button title={isMuted ? t("Enable wind", "开启风声") : t("Mute wind", "关闭风声")} onClick={toggleSound}>{isMuted ? <VolumeX/> : <Volume2/>}</button>
        {onToggleSpecs && !isFullscreen && <button title={t("Knowledge graph", "文献图谱")} onClick={onToggleSpecs}><Network/></button>}
        <button title={isFullscreen ? t("Exit fullscreen", "退出全屏") : t("Fullscreen", "全屏")} onClick={toggleFullscreen}>{isFullscreen ? <Minimize/> : <Maximize/>}</button>
        </>}
      </div>
      {!overview && destinations}
      <div className={ui.credits}><a href="https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9" target="_blank" rel="noreferrer">Esri World Imagery</a> · <a href="https://mapterhorn.com/attribution/" target="_blank" rel="noreferrer">Mapterhorn DEM</a> · OpenFreeMap © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></div>
    </div>
  );
}
