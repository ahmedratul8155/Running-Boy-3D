import * as THREE from 'three';
import { MapThemeConfig, MapThemeId } from './types';
import { getRoadTexture } from './textures';

export const MAP_CONFIGS: Record<MapThemeId, MapThemeConfig> = {
  NEON_CITY: {
    id: 'NEON_CITY',
    name: 'Paris Twilight',
    tagline: 'Haussmann avenues & evening lights',
    skyColor: '#1b2342',
    fogColor: '#252d4d',
    fogNear: 45,
    fogFar: 210,
    sunColor: '#ffd7a8',
    ambientColor: '#48557a',
    groundColor: '#363b47',
    roadColor: '#262930',
    laneDividerColor: '#e2e8f0',
    railColor: '#94a3b8',
    railTieColor: '#4a3525',
    trainColors: ['#2c3e50', '#c0392b', '#7f8c8d'],
    trainAccentColor: '#f59e0b',
    hurdleColor: '#d97706',
    sceneryType: 'cyber',
    barrierBannerText: 'TRAVAUX',
  },
  SUNSET_DESERT: {
    id: 'SUNSET_DESERT',
    name: 'Lisbon Sunset',
    tagline: 'Golden stone streets & terracotta roofs',
    skyColor: '#e88b5a',
    fogColor: '#d97852',
    fogNear: 42,
    fogFar: 195,
    sunColor: '#ffe0a3',
    ambientColor: '#9c5a40',
    groundColor: '#b8946e',
    roadColor: '#7a6855',
    laneDividerColor: '#f5f5f4',
    railColor: '#94a3b8',
    railTieColor: '#5c4033',
    trainColors: ['#b45309', '#f59e0b', '#334155'],
    trainAccentColor: '#fef08a',
    hurdleColor: '#ea580c',
    sceneryType: 'desert',
    barrierBannerText: 'CAUTION',
  },
  SAKURA_GARDEN: {
    id: 'SAKURA_GARDEN',
    name: 'Prague Spring',
    tagline: 'Pastel European facades & cherry trees',
    skyColor: '#7ebce6',
    fogColor: '#c7dff2',
    fogNear: 48,
    fogFar: 210,
    sunColor: '#fffbeb',
    ambientColor: '#7c93ad',
    groundColor: '#58784e',
    roadColor: '#373e47',
    laneDividerColor: '#f8fafc',
    railColor: '#94a3b8',
    railTieColor: '#4e342e',
    trainColors: ['#0f766e', '#e11d48', '#e2e8f0'],
    trainAccentColor: '#facc15',
    hurdleColor: '#dc2626',
    sceneryType: 'sakura',
    barrierBannerText: 'CLEARANCE 3.5M',
  },
};

export class MaterialManager {
  private static instance: MaterialManager;
  public goldCoinMaterial: THREE.MeshStandardMaterial;
  public coinEdgeMaterial: THREE.MeshStandardMaterial;
  public metalMaterial: THREE.MeshStandardMaterial;
  public glassMaterial: THREE.MeshPhysicalMaterial;
  public glowCyanMaterial: THREE.MeshBasicMaterial;
  public glowPinkMaterial: THREE.MeshBasicMaterial;
  public glowYellowMaterial: THREE.MeshBasicMaterial;

  private constructor() {
    this.goldCoinMaterial = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      metalness: 0.88,
      roughness: 0.22,
      emissive: 0x332200,
      emissiveIntensity: 0.25,
    });

    this.coinEdgeMaterial = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      metalness: 0.92,
      roughness: 0.18,
    });

    this.metalMaterial = new THREE.MeshStandardMaterial({
      color: 0x8899aa,
      metalness: 0.82,
      roughness: 0.32,
    });

    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      metalness: 0.1,
      roughness: 0.1,
      transparent: true,
      opacity: 0.78,
    });

    this.glowCyanMaterial = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.glowPinkMaterial = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    this.glowYellowMaterial = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  }

  public static getInstance(): MaterialManager {
    if (!MaterialManager.instance) {
      MaterialManager.instance = new MaterialManager();
    }
    return MaterialManager.instance;
  }

  public createRoadMaterial(theme: MapThemeId): THREE.MeshStandardMaterial {
    const tex = getRoadTexture(theme);
    tex.repeat.set(1, 10);
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.78,
      metalness: 0.08,
    });
  }
}
