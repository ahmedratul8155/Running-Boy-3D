import * as THREE from 'three';
import { MapThemeId } from './types';

/**
 * High-Detail Procedural Canvas Texture Generators
 * Realistic asphalt grain, European cobblestones, weathered railway ballast,
 * Haussmann/Baroque building facades, mansard roofs, and commuter train panels.
 */

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getRoadTexture(theme: MapThemeId): THREE.CanvasTexture {
  const cacheKey = `road_real_${theme}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  if (theme === 'NEON_CITY') {
    // Paris Twilight: Realistic dark European asphalt + granite tramway pavers
    ctx.fillStyle = '#252830';
    ctx.fillRect(0, 0, 512, 1024);

    // Asphalt mineral aggregate grain
    for (let i = 0; i < 4500; i++) {
      const x = (i * 173) % 512;
      const y = (i * 317) % 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle cobblestone tramway strips inside each lane
    ctx.fillStyle = 'rgba(18, 20, 26, 0.35)';
    [85, 256, 426].forEach((cx) => {
      ctx.fillRect(cx - 56, 0, 112, 1024);
    });
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 2;
    for (let y = 0; y < 1024; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    // Realistic European dashed white lane markings
    ctx.fillStyle = '#e2e8f0';
    for (let y = 16; y < 1024; y += 96) {
      ctx.fillRect(166, y, 8, 52);
      ctx.fillRect(338, y, 8, 52);
    }

    // Subtle curb gutter lines
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 18, 1024);
    ctx.fillRect(494, 0, 18, 1024);
  } else if (theme === 'SUNSET_DESERT') {
    // Lisbon Sunset: Warm European cobblestone & limestone gravel street
    ctx.fillStyle = '#8a735e';
    ctx.fillRect(0, 0, 512, 1024);

    // Cobblestone grid pattern
    for (let y = 0; y < 1024; y += 28) {
      const offset = (Math.floor(y / 28) % 2) * 20;
      for (let x = -20; x < 512; x += 40) {
        const shade = ((x * 7 + y * 13) % 30) - 15;
        ctx.fillStyle = `rgb(${152 + shade}, ${126 + shade}, ${102 + shade})`;
        ctx.fillRect(x + offset + 2, y + 2, 36, 24);
      }
    }

    // Worn tire/tramway tracks along the 3 lanes
    ctx.fillStyle = 'rgba(60, 42, 28, 0.22)';
    [85, 256, 426].forEach((cx) => {
      ctx.fillRect(cx - 50, 0, 100, 1024);
    });

    // Warm cream painted lane dividers
    ctx.fillStyle = 'rgba(254, 243, 199, 0.85)';
    for (let y = 20; y < 1024; y += 96) {
      ctx.fillRect(166, y, 8, 48);
      ctx.fillRect(338, y, 8, 48);
    }
  } else {
    // Prague Spring: Clean European slate-grey asphalt + stone paving borders
    ctx.fillStyle = '#39404a';
    ctx.fillRect(0, 0, 512, 1024);

    // Asphalt noise grain
    for (let i = 0; i < 4500; i++) {
      const x = (i * 197) % 512;
      const y = (i * 283) % 1024;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Granite border paving
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 22, 1024);
    ctx.fillRect(490, 0, 22, 1024);

    // Crisp white lane markings
    ctx.fillStyle = '#f8fafc';
    for (let y = 16; y < 1024; y += 96) {
      ctx.fillRect(166, y, 8, 52);
      ctx.fillRect(338, y, 8, 52);
    }

    // Subtle fallen spring petals along gutters
    ctx.fillStyle = 'rgba(251, 182, 206, 0.45)';
    for (let i = 0; i < 36; i++) {
      const px = i % 2 === 0 ? 12 + (i * 7) % 28 : 472 + (i * 7) % 28;
      const py = (i * 89) % 1010 + 4;
      ctx.beginPath();
      ctx.ellipse(px, py, 6, 3.5, i * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getCobblestoneTexture(): THREE.CanvasTexture {
  const cacheKey = 'eu_cobblestone';
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#4b5058';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 32) {
    const offset = (Math.floor(y / 32) % 2) * 20;
    for (let x = -20; x < 512; x += 40) {
      const v = 105 + ((x * 13 + y * 29) % 36);
      ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 8})`;
      ctx.fillRect(x + offset + 2, y + 2, 36, 28);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getEuropeanFacadeTexture(
  wallColorHex: string,
  shutterColorHex: string,
  isNight: boolean,
  variant: number
): THREE.CanvasTexture {
  const cacheKey = `eu_facade_${wallColorHex}_${shutterColorHex}_${isNight}_${variant}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Plaster / Stone wall base
  ctx.fillStyle = wallColorHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal stone ashlar courses
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Ground floor storefront arches / dark stone base (bottom 150px)
  ctx.fillStyle = '#2d3138';
  ctx.fillRect(0, 365, 512, 147);
  ctx.fillStyle = '#d6cfc2';
  ctx.fillRect(0, 355, 512, 12);

  // Storefront arched shop windows
  [55, 195, 335].forEach((wx) => {
    ctx.fillStyle = isNight ? '#ffd580' : '#1e293b';
    ctx.fillRect(wx, 388, 120, 110);
    ctx.strokeStyle = '#a89f91';
    ctx.lineWidth = 6;
    ctx.strokeRect(wx, 388, 120, 110);

    // Glass reflection slash
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(wx + 10, 392);
    ctx.lineTo(wx + 45, 392);
    ctx.lineTo(wx + 20, 492);
    ctx.lineTo(wx + 5, 492);
    ctx.fill();
  });

  // Upper floor tall European arched/rectangular windows (2 rows x 3 columns)
  [48, 206, 364].forEach((wx, colIdx) => {
    [45, 198].forEach((wy, rowIdx) => {
      const lit = isNight && ((colIdx + rowIdx + variant) % 2 === 0);

      // Wooden Shutters left & right
      ctx.fillStyle = shutterColorHex;
      ctx.fillRect(wx - 22, wy, 20, 112);
      ctx.fillRect(wx + 98, wy, 20, 112);

      // Stone window surround / frame
      ctx.fillStyle = '#e7e2d8';
      ctx.fillRect(wx - 4, wy - 6, 104, 124);

      // Window glass pane
      ctx.fillStyle = lit ? '#ffdf85' : '#1e2a3a';
      ctx.fillRect(wx, wy, 96, 112);

      // Mullion crossbars
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(wx + 46, wy, 4, 112);
      ctx.fillRect(wx, wy + 52, 96, 4);

      // Glass sheen
      if (!lit) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.22)';
        ctx.beginPath();
        ctx.moveTo(wx + 6, wy + 4);
        ctx.lineTo(wx + 34, wy + 4);
        ctx.lineTo(wx + 12, wy + 106);
        ctx.lineTo(wx + 4, wy + 106);
        ctx.fill();
      }
    });
  });

  // Decorative top stone cornice band
  ctx.fillStyle = '#e5dfd3';
  ctx.fillRect(0, 0, 512, 22);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(0, 22, 512, 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getRoofTileTexture(colorHex: string): THREE.CanvasTexture {
  const cacheKey = `eu_roof_${colorHex}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = colorHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    for (let x = (y % 40 === 0 ? 0 : 12); x < 256; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 20);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getTrainGraffitiTexture(theme: MapThemeId, variant = 0): THREE.CanvasTexture {
  const cacheKey = `train_real_${theme}_${variant}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Realistic brushed European metro carriage body
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 256);
  if (theme === 'NEON_CITY') {
    bgGrad.addColorStop(0, '#334155');
    bgGrad.addColorStop(0.5, '#1e293b');
    bgGrad.addColorStop(1, '#0f172a');
  } else if (theme === 'SUNSET_DESERT') {
    bgGrad.addColorStop(0, '#d97706');
    bgGrad.addColorStop(0.5, '#b45309');
    bgGrad.addColorStop(1, '#78350f');
  } else {
    bgGrad.addColorStop(0, '#0f766e');
    bgGrad.addColorStop(0.5, '#115e59');
    bgGrad.addColorStop(1, '#134e4a');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Brushed metal horizontal trim stripe
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 108, 512, 16);
  ctx.fillStyle = theme === 'NEON_CITY' ? '#ef4444' : theme === 'SUNSET_DESERT' ? '#facc15' : '#fb7185';
  ctx.fillRect(0, 124, 512, 10);

  // Realistic recessed passenger windows with reflections & doors
  for (let x = 28; x < 470; x += 92) {
    // Window frame
    ctx.fillStyle = '#090d16';
    ctx.fillRect(x, 32, 68, 58);
    // Tinted glass
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(x + 4, 36, 60, 50);
    // Diagonal reflection
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 10, 36);
    ctx.lineTo(x + 30, 36);
    ctx.lineTo(x + 14, 86);
    ctx.lineTo(x + 4, 86);
    ctx.fill();
  }

  // Subtle European transit crest / line number & weathered grime
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(0, 210, 512, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 22px Outfit, sans-serif';
  ctx.textAlign = 'center';
  const lines = ['EURO EXPRESS · LINE 1', 'METRO NORD · EXPRESS', 'CITY TRAM · 204'];
  ctx.fillText(lines[variant % lines.length], 256, 182);

  // Subtle street graffiti tag on lower panel (realistic urban detail)
  if (variant % 2 === 0) {
    ctx.save();
    ctx.translate(120, 195);
    ctx.rotate(-0.06);
    ctx.font = '900 34px Impact, sans-serif';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('RB-26', 0, 0);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeText('RB-26', 0, 0);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getCautionStripesTexture(): THREE.CanvasTexture {
  const cacheKey = 'caution_stripes_real';
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 0, 256, 64);

  ctx.fillStyle = '#18181b';
  for (let x = -64; x < 320; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 64);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 40, 0);
    ctx.lineTo(x + 16, 64);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}

export function getBillboardTexture(index: number, theme: MapThemeId): THREE.CanvasTexture {
  const cacheKey = `billboard_eu_${theme}_${index}`;
  if (textureCache.has(cacheKey)) {
    return textureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const palettes = [
    ['#1e293b', '#b91c1c'],
    ['#0f172a', '#0284c7'],
    ['#451a03', '#d97706'],
    ['#134e4a', '#059669'],
  ];
  const pair = palettes[index % palettes.length];

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, pair[0]);
  grad.addColorStop(1, pair[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  const ads = [
    { title: 'RUNNING BOY', sub: 'EUROPEAN STREET TOUR' },
    { title: 'CAFÉ METRO', sub: 'ESPRESSO · BOULANGERIE' },
    { title: 'GRAND OPERA', sub: 'PARIS · PRAGUE · LISBON' },
    { title: 'EURO RAIL', sub: 'EXPRESS CITY LINE' },
  ];
  const ad = ads[index % ads.length];

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 42px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(ad.title, 256, 112);

  ctx.font = '700 22px Outfit, sans-serif';
  ctx.fillStyle = '#fde047';
  ctx.fillText(ad.sub, 256, 168);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(cacheKey, texture);
  return texture;
}
