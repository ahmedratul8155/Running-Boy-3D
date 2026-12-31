import * as THREE from 'three';

export interface ProceduralTextureSet {
  skinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  fabricMap: THREE.CanvasTexture;
  fabricBump: THREE.CanvasTexture;
  denimMap: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  hairMap: THREE.CanvasTexture;
}

let cachedTextures: ProceduralTextureSet | null = null;

function createCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  isSRGB: boolean,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getCharacterTextures(): ProceduralTextureSet {
  if (cachedTextures) return cachedTextures;

  // 1. Clean Pixar-style smooth warm skin gradient (no dirty noise)
  const skinMap = createCanvasTexture(
    128,
    (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.55, '#fff5ef');
      grad.addColorStop(1, '#ffeae0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
    },
    true,
    1,
    1
  );

  const skinBump = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 600; i++) {
        const x = (i * 67) % s;
        const y = (i * 113) % s;
        ctx.fillStyle = 'rgb(134,134,134)';
        ctx.fillRect(x, y, 1, 1);
      }
    },
    false,
    3,
    3
  );

  // 2. Soft smooth animated cloth weave
  const fabricMap = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#edf2f7';
      for (let y = 0; y < s; y += 6) {
        ctx.fillRect(0, y, s, 2);
      }
      for (let x = 0; x < s; x += 6) {
        ctx.fillRect(x, 0, 2, s);
      }
    },
    true,
    3,
    3
  );

  const fabricBump = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#787878';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#8c8c8c';
      for (let y = 0; y < s; y += 6) {
        for (let x = 0; x < s; x += 6) {
          ctx.fillRect(x, y, 3, 3);
        }
      }
    },
    false,
    4,
    4
  );

  // 3. Soft diagonal denim / joggers texture
  const denimMap = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#f4f6f9';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#dde4ee';
      ctx.lineWidth = 2;
      for (let i = -s; i < s * 2; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + s, s);
        ctx.stroke();
      }
    },
    true,
    3,
    3
  );

  // 4. Smooth pebbled sneaker leather bump
  const leatherBump = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#787878';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 400; i++) {
        const x = (i * 59) % s;
        const y = (i * 101) % s;
        ctx.fillStyle = 'rgb(148,148,148)';
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    false,
    3,
    3
  );

  // 5. Glossy animated hair sheen strands
  const hairMap = createCanvasTexture(
    128,
    (ctx, s) => {
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, s, s);
      for (let x = 0; x < s; x += 4) {
        const v = 220 + ((x * 23) % 32);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(x, 0, 2, s);
      }
    },
    true,
    2,
    2
  );

  cachedTextures = {
    skinMap,
    skinBump,
    fabricMap,
    fabricBump,
    denimMap,
    leatherBump,
    hairMap,
  };
  return cachedTextures;
}

/**
 * Appealing 3D Cartoon-Real Sculpted Head (Motu Patlu / Shiva / Pixar proportions):
 * Smooth rounded cheeks, soft brow curve, friendly tapered chin.
 */
export function createCartoonHeadGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.184, 30, 24);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / 0.184;

    // Appealing animated proportions: plump friendly cheeks, soft oval crown
    x *= 0.96;
    y *= 1.07;
    z *= 0.98;

    // Gentle cheek fullness in lower-mid front face (+Z)
    if (z > 0.02 && ny < 0.08 && ny > -0.62) {
      const cheekY = Math.exp(-Math.pow((ny + 0.22) / 0.28, 2));
      const cheekX = Math.exp(-Math.pow((Math.abs(x) - 0.085) / 0.06, 2));
      z += cheekY * cheekX * 0.022;
      x *= 1 + cheekY * 0.07;
    }

    // Smooth chin tuck below mouth
    if (ny < -0.55) {
      const t = Math.min(1, (-ny - 0.55) / 0.45);
      x *= 1 - t * 0.24;
      if (z > 0) z *= 1 - t * 0.14;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth organic 3D Animated Jacket/Kurta Torso (no boxy armor plates).
 */
export function createCartoonTorsoGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.155, 0.02),
    new THREE.Vector2(0.168, 0.10),
    new THREE.Vector2(0.175, 0.20),
    new THREE.Vector2(0.182, 0.30),
    new THREE.Vector2(0.180, 0.39),
    new THREE.Vector2(0.155, 0.46),
    new THREE.Vector2(0.105, 0.495),
    new THREE.Vector2(0.005, 0.505),
  ];

  const geo = new THREE.LatheGeometry(profile, 26);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const chestT = THREE.MathUtils.clamp((y - 0.08) / 0.36, 0, 1);
    x *= 1.06 + chestT * 0.08;
    z *= 0.80 + chestT * 0.04;

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth rounded 3D leg thigh (y = -0.365 knee to y = 0 hip).
 */
export function createCartoonThighGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.005, -0.37),
    new THREE.Vector2(0.064, -0.35),
    new THREE.Vector2(0.072, -0.25),
    new THREE.Vector2(0.082, -0.12),
    new THREE.Vector2(0.085, -0.02),
    new THREE.Vector2(0.005, 0.02),
  ];
  const geo = new THREE.LatheGeometry(profile, 18);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth rounded 3D shin/jogger cuff (y = -0.365 ankle to y = 0 knee).
 */
export function createCartoonShinGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.005, -0.37),
    new THREE.Vector2(0.052, -0.35),
    new THREE.Vector2(0.058, -0.24),
    new THREE.Vector2(0.066, -0.11),
    new THREE.Vector2(0.064, -0.02),
    new THREE.Vector2(0.005, 0.01),
  ];
  const geo = new THREE.LatheGeometry(profile, 18);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth 3D jacket sleeve / upper arm (y = -0.24 elbow to y = 0 shoulder).
 */
export function createCartoonUpperArmGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.005, -0.245),
    new THREE.Vector2(0.048, -0.225),
    new THREE.Vector2(0.054, -0.12),
    new THREE.Vector2(0.060, -0.02),
    new THREE.Vector2(0.005, 0.025),
  ];
  const geo = new THREE.LatheGeometry(profile, 16);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth tapered cartoon-real forearm (y = -0.23 wrist to y = 0 elbow).
 */
export function createCartoonForearmGeometry(): THREE.BufferGeometry {
  const profile = [
    new THREE.Vector2(0.005, -0.235),
    new THREE.Vector2(0.036, -0.22),
    new THREE.Vector2(0.044, -0.11),
    new THREE.Vector2(0.048, -0.02),
    new THREE.Vector2(0.005, 0.01),
  ];
  const geo = new THREE.LatheGeometry(profile, 16);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Chunky beveled sneaker outsole (Subway Surfers / animated hero footwear).
 */
export function createSneakerSoleGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.068, -0.078);
  shape.lineTo(0.068, -0.078);
  shape.quadraticCurveTo(0.082, 0.04, 0.074, 0.16);
  shape.quadraticCurveTo(0.056, 0.225, 0, 0.225);
  shape.quadraticCurveTo(-0.056, 0.225, -0.074, 0.16);
  shape.quadraticCurveTo(-0.082, 0.04, -0.068, -0.078);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.034,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.009,
    bevelSegments: 3,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}
