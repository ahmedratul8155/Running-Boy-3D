import * as THREE from 'three';
import {
  CharacterConfig,
  CharacterId,
  CharacterWardrobe,
  PlayerAction,
} from './types';
import { DEFAULT_WARDROBE, getCharacterConfig } from './charactersData';
import {
  createCartoonForearmGeometry,
  createCartoonHeadGeometry,
  createCartoonShinGeometry,
  createCartoonThighGeometry,
  createCartoonTorsoGeometry,
  createCartoonUpperArmGeometry,
  createSneakerSoleGeometry,
  getCharacterTextures,
} from './characterGeometry';

let sharedGeos: {
  head: THREE.BufferGeometry;
  torso: THREE.BufferGeometry;
  thigh: THREE.BufferGeometry;
  shin: THREE.BufferGeometry;
  upperArm: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  sneakerSole: THREE.BufferGeometry;
} | null = null;

function getSharedGeos() {
  if (!sharedGeos) {
    sharedGeos = {
      head: createCartoonHeadGeometry(),
      torso: createCartoonTorsoGeometry(),
      thigh: createCartoonThighGeometry(),
      shin: createCartoonShinGeometry(),
      upperArm: createCartoonUpperArmGeometry(),
      forearm: createCartoonForearmGeometry(),
      sneakerSole: createSneakerSoleGeometry(),
    };
  }
  return sharedGeos;
}

const badgeTextureCache = new Map<string, THREE.CanvasTexture>();

function createJerseyNumberTexture(
  num: string,
  bgColor: number,
  stripeColor: number
): THREE.CanvasTexture {
  const key = `jersey_${num}_${bgColor}_${stripeColor}`;
  const cached = badgeTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bgHex = `#${bgColor.toString(16).padStart(6, '0')}`;
  const stripeHex = `#${stripeColor.toString(16).padStart(6, '0')}`;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = stripeHex;
  ctx.globalAlpha = 0.35;
  ctx.fillRect(28, 0, 34, 256);
  ctx.fillRect(194, 0, 34, 256);
  ctx.globalAlpha = 1;

  ctx.font = '900 132px Outfit, Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#090d16';
  ctx.strokeText(num, 128, 134);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(num, 128, 134);

  ctx.fillStyle = stripeHex;
  ctx.fillRect(68, 206, 120, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  badgeTextureCache.set(key, tex);
  return tex;
}

function createTeeGraphicTexture(accentColor: number): THREE.CanvasTexture {
  const key = `tee_${accentColor}`;
  const cached = badgeTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const accentHex = `#${accentColor.toString(16).padStart(6, '0')}`;

  // Gen Z Y2K 4-point star + lightning bolt graphic
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.roundRect(28, 36, 200, 184, 34);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = accentHex;
  ctx.stroke();

  // Star burst
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.moveTo(128, 56);
  ctx.lineTo(148, 108);
  ctx.lineTo(200, 128);
  ctx.lineTo(148, 148);
  ctx.lineTo(128, 200);
  ctx.lineTo(108, 148);
  ctx.lineTo(56, 128);
  ctx.lineTo(108, 108);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 128, 18, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  badgeTextureCache.set(key, tex);
  return tex;
}

export class RunningBoyCharacter {
  public group: THREE.Group;
  private modelRoot: THREE.Group;
  private bodyFacing: THREE.Group;

  // Articulated Skeleton
  private pelvis!: THREE.Group;
  private torso!: THREE.Group;
  private head!: THREE.Group;
  private leftUpperArm!: THREE.Group;
  private leftForearm!: THREE.Group;
  private rightUpperArm!: THREE.Group;
  private rightForearm!: THREE.Group;
  private leftThigh!: THREE.Group;
  private leftShin!: THREE.Group;
  private leftFoot!: THREE.Group;
  private rightThigh!: THREE.Group;
  private rightShin!: THREE.Group;
  private rightFoot!: THREE.Group;

  // Expressive Secondary Animated Parts
  private eyelids: THREE.Mesh[] = [];

  // Gear & VFX
  private hoverboard!: THREE.Group;
  private jetpack!: THREE.Group;
  private superSprings!: THREE.Group;
  private overdriveAura!: THREE.Group;
  private contactShadow!: THREE.Mesh;

  private runCycleTime: number = 0;
  private currentRollAngle: number = 0;
  private blinkTimer: number = 1.8;
  private currentCharacterId: CharacterId = 'kairo';
  private currentWardrobe: CharacterWardrobe = { ...DEFAULT_WARDROBE };

  constructor(
    initialCharacter: CharacterId = 'kairo',
    initialWardrobe: CharacterWardrobe = DEFAULT_WARDROBE
  ) {
    this.group = new THREE.Group();
    this.modelRoot = new THREE.Group();
    this.bodyFacing = new THREE.Group();
    this.bodyFacing.rotation.y = Math.PI;
    this.modelRoot.add(this.bodyFacing);
    this.group.add(this.modelRoot);

    this.currentCharacterId = initialCharacter;
    this.currentWardrobe = { ...initialWardrobe };
    const cfg = getCharacterConfig(initialCharacter);
    this.buildCharacterMesh(cfg, this.currentWardrobe);
    this.buildGearAndAura(cfg);
    this.buildContactShadow();
  }

  public setCharacter(id: CharacterId, wardrobe: CharacterWardrobe = DEFAULT_WARDROBE) {
    if (
      this.currentCharacterId === id &&
      this.currentWardrobe.top === wardrobe.top &&
      this.currentWardrobe.pant === wardrobe.pant &&
      this.currentWardrobe.shoe === wardrobe.shoe
    ) {
      return;
    }
    this.currentCharacterId = id;
    this.currentWardrobe = { ...wardrobe };

    while (this.bodyFacing.children.length > 0) {
      this.bodyFacing.remove(this.bodyFacing.children[0]);
    }
    this.eyelids = [];

    const cfg = getCharacterConfig(id);
    this.buildCharacterMesh(cfg, this.currentWardrobe);
    if (this.jetpack && this.torso) {
      this.torso.add(this.jetpack);
    }

    this.hoverboard.children.forEach((child) => {
      if ((child as THREE.Mesh).isMesh && child.name === 'glow') {
        ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(cfg.glowColor);
      }
    });
  }

  private buildContactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.62)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = new THREE.CanvasTexture(canvas);
    const geo = new THREE.PlaneGeometry(1.35, 1.35);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(geo, mat);
    this.contactShadow.position.y = 0.03;
    this.group.add(this.contactShadow);
  }

  private buildCharacterMesh(cfg: CharacterConfig, wardrobe: CharacterWardrobe) {
    const tex = getCharacterTextures();
    const geos = getSharedGeos();
    const pal = cfg.palette;

    const topColor =
      wardrobe.top === 'hoodie'
        ? pal.hoodie
        : wardrobe.top === 'tshirt'
        ? pal.tshirt
        : wardrobe.top === 'shirt'
        ? pal.shirt
        : wardrobe.top === 'jersey'
        ? pal.jersey
        : pal.suit;

    const pantColor =
      wardrobe.pant === 'jeans'
        ? pal.jeans
        : wardrobe.pant === 'cargo'
        ? pal.cargo
        : wardrobe.pant === 'joggers'
        ? pal.joggers
        : pal.shorts;

    const shoeColor =
      wardrobe.shoe === 'sneakers'
        ? pal.sneakers
        : wardrobe.shoe === 'boots'
        ? pal.boots
        : wardrobe.shoe === 'shoes'
        ? pal.shoes
        : wardrobe.shoe === 'slippers'
        ? pal.slippers
        : pal.chappal;

    const isFormalSuit = wardrobe.top === 'suit';
    const isShortSleeve = wardrobe.top === 'tshirt' || wardrobe.top === 'jersey';
    const isShorts = wardrobe.pant === 'shorts';

    const topMat = new THREE.MeshPhysicalMaterial({
      color: topColor,
      map: tex.fabricMap,
      bumpMap: tex.fabricBump,
      bumpScale: 0.005,
      roughness: isFormalSuit ? 0.44 : 0.65,
      metalness: isFormalSuit ? 0.16 : 0.06,
      sheen: 0.45,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color(topColor).lerp(new THREE.Color(0xffffff), 0.35),
      clearcoat: isFormalSuit ? 0.15 : 0.0,
    });

    const secondaryMat = new THREE.MeshPhysicalMaterial({
      color: wardrobe.top === 'jersey' ? pal.jerseyStripe : pal.hoodieVest,
      map: tex.fabricMap,
      roughness: 0.55,
      metalness: 0.1,
      sheen: 0.4,
    });

    const pantsMat = new THREE.MeshPhysicalMaterial({
      color: pantColor,
      map: wardrobe.pant === 'jeans' ? tex.denimMap : tex.fabricMap,
      roughness: 0.72,
      metalness: 0.04,
      sheen: 0.3,
    });

    const skinMat = new THREE.MeshPhysicalMaterial({
      color: cfg.skinColor,
      map: tex.skinMap,
      bumpMap: tex.skinBump,
      bumpScale: 0.002,
      roughness: 0.46,
      metalness: 0.0,
      sheen: 0.35,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xffb49a),
      clearcoat: 0.08,
    });

    const hairMat = new THREE.MeshPhysicalMaterial({
      color: cfg.hairColor,
      map: tex.hairMap,
      roughness: 0.48,
      metalness: 0.06,
      sheen: 0.55,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(cfg.hairColor).lerp(new THREE.Color(0xffffff), 0.4),
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: wardrobe.top === 'suit' ? pal.suitTie : pal.accent,
      roughness: 0.35,
      metalness: 0.25,
      clearcoat: 0.25,
    });

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x292524,
      bumpMap: tex.leatherBump,
      bumpScale: 0.008,
      roughness: 0.42,
      metalness: 0.12,
    });

    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.22,
      metalness: 0.85,
      clearcoat: 0.35,
    });

    const whiteClothMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.42,
      metalness: 0.02,
    });

    const shoeMat = new THREE.MeshPhysicalMaterial({
      color: shoeColor,
      bumpMap: tex.leatherBump,
      bumpScale: 0.006,
      roughness: wardrobe.shoe === 'shoes' ? 0.2 : wardrobe.shoe === 'boots' ? 0.45 : 0.36,
      metalness: wardrobe.shoe === 'shoes' ? 0.22 : 0.08,
      clearcoat: wardrobe.shoe === 'shoes' ? 0.65 : 0.24,
    });

    const soleMat = new THREE.MeshStandardMaterial({
      color: wardrobe.shoe === 'boots' || wardrobe.shoe === 'shoes' ? 0x18181b : 0xf8fafc,
      roughness: 0.55,
      metalness: 0.04,
    });

    const scaleX = cfg.bodyScaleX ?? 1.0;
    const scaleZ = cfg.bodyScaleZ ?? 1.0;

    // 1. Pelvis / Hip Root
    this.pelvis = new THREE.Group();
    this.pelvis.position.y = 0.86;
    this.bodyFacing.add(this.pelvis);

    const hipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.165, 20, 16), pantsMat);
    hipMesh.scale.set(1.08 * scaleX, 0.72, 0.86 * scaleZ);
    hipMesh.position.y = 0.03;
    hipMesh.castShadow = true;
    hipMesh.receiveShadow = true;
    this.pelvis.add(hipMesh);

    if (wardrobe.top !== 'jersey') {
      const belt = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.024, 10, 24), leatherMat);
      belt.rotation.x = Math.PI / 2;
      belt.scale.set(1.06 * scaleX, 0.84 * scaleZ, 1);
      belt.position.y = 0.092;
      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.048, 0.024), goldMat);
      buckle.position.set(0, 0.092, 0.135 * scaleZ);
      this.pelvis.add(belt, buckle);
    }

    // 2. Torso & Top Dress Style
    this.torso = new THREE.Group();
    this.torso.position.y = 0.09;
    this.pelvis.add(this.torso);

    const torsoMesh = new THREE.Mesh(geos.torso, topMat);
    torsoMesh.scale.set(scaleX, 1, scaleZ);
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    this.torso.add(torsoMesh);

    if (wardrobe.top === 'hoodie') {
      [-1, 1].forEach((side) => {
        const vestPanel = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.24, 6, 12), secondaryMat);
        vestPanel.scale.set(1.15 * scaleX, 1, 0.45);
        vestPanel.position.set(side * 0.095 * scaleX, 0.26, 0.115 * scaleZ);
        vestPanel.rotation.z = side * -0.06;
        vestPanel.castShadow = true;
        this.torso.add(vestPanel);
      });

      const vestBack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.165, 0.155, 0.34, 16, 1, false, Math.PI * 0.58, Math.PI * 0.84),
        secondaryMat
      );
      vestBack.scale.set(1.08 * scaleX, 1, 0.82 * scaleZ);
      vestBack.position.set(0, 0.26, -0.01);
      this.torso.add(vestBack);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.032, 12, 22), accentMat);
      collar.rotation.x = Math.PI / 2 + 0.12;
      collar.scale.set(scaleX * 0.95, 0.95, 1);
      collar.position.set(0, 0.485, 0.01);
      this.torso.add(collar);
    } else if (wardrobe.top === 'tshirt') {
      // Crew neck ring + Gen Z Chest Graphic
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.018, 10, 22), accentMat);
      collar.rotation.x = Math.PI / 2 + 0.12;
      collar.position.set(0, 0.488, 0.01);
      this.torso.add(collar);

      const teeTex = createTeeGraphicTexture(pal.accent);
      const teePlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.17, 0.17),
        new THREE.MeshBasicMaterial({ map: teeTex, transparent: true })
      );
      teePlate.position.set(0, 0.30, 0.152 * scaleZ);
      const teeBack = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.16),
        new THREE.MeshBasicMaterial({ map: teeTex, transparent: true })
      );
      teeBack.position.set(0, 0.30, -0.152 * scaleZ);
      teeBack.rotation.y = Math.PI;
      this.torso.add(teePlate, teeBack);
    } else if (wardrobe.top === 'shirt') {
      // Crisp Collared Button-Up Shirt: Spread Collar + Button Placket + 4 Buttons + Chest Pocket
      [-1, 1].forEach((side) => {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.044, 0.024), topMat);
        flap.position.set(side * 0.056 * scaleX, 0.47, 0.095 * scaleZ);
        flap.rotation.set(0.35, side * -0.25, side * -0.35);
        this.torso.add(flap);
      });

      const placket = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.38, 0.014), topMat);
      placket.position.set(0, 0.26, 0.148 * scaleZ);
      this.torso.add(placket);

      for (let i = 0; i < 4; i++) {
        const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.01, 10), leatherMat);
        btn.rotation.x = Math.PI / 2;
        btn.position.set(0, 0.39 - i * 0.075, 0.156 * scaleZ);
        this.torso.add(btn);
      }

      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.014), accentMat);
      pocket.position.set(0.088 * scaleX, 0.33, 0.148 * scaleZ);
      this.torso.add(pocket);
    } else if (wardrobe.top === 'jersey') {
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.024, 10, 22), secondaryMat);
      collar.rotation.x = Math.PI / 2 + 0.12;
      collar.position.set(0, 0.485, 0.01);
      this.torso.add(collar);

      const numTex = createJerseyNumberTexture(cfg.jerseyNumber, pal.jersey, pal.jerseyStripe);
      const plateMat = new THREE.MeshBasicMaterial({ map: numTex });
      const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.2), plateMat);
      frontPlate.position.set(0, 0.28, 0.152 * scaleZ);
      const backPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.23), plateMat);
      backPlate.position.set(0, 0.28, -0.152 * scaleZ);
      backPlate.rotation.y = Math.PI;
      this.torso.add(frontPlate, backPlate);
    } else if (wardrobe.top === 'suit') {
      const shirtFront = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.26, 4), whiteClothMat);
      shirtFront.rotation.z = Math.PI;
      shirtFront.rotation.y = Math.PI / 4;
      shirtFront.scale.set(1.15 * scaleX, 1, 0.32);
      shirtFront.position.set(0, 0.34, 0.142 * scaleZ);
      this.torso.add(shirtFront);

      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.22, 0.016), accentMat);
      tie.position.set(0, 0.33, 0.158 * scaleZ);
      const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.022), accentMat);
      tieKnot.position.set(0, 0.44, 0.156 * scaleZ);
      this.torso.add(tie, tieKnot);

      [-1, 1].forEach((side) => {
        const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.28, 0.025), secondaryMat);
        lapel.position.set(side * 0.078 * scaleX, 0.31, 0.142 * scaleZ);
        lapel.rotation.z = side * -0.18;
        this.torso.add(lapel);
      });

      const pocketSquare = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.024, 0.016), accentMat);
      pocketSquare.position.set(0.095 * scaleX, 0.34, 0.152 * scaleZ);
      this.torso.add(pocketSquare);
    }

    if (cfg.hasBackpack && wardrobe.top === 'hoodie') {
      const pack = new THREE.Group();
      const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 8, 14), secondaryMat);
      bag.scale.set(1.1, 1, 0.65);
      bag.castShadow = true;
      const pocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.06, 6, 12), accentMat);
      pocket.scale.set(1.1, 1, 0.55);
      pocket.position.set(0, -0.05, -0.058);
      pack.add(bag, pocket);
      pack.position.set(0, 0.28, -0.175 * scaleZ);
      this.torso.add(pack);
    }

    // 3. Head & Face
    this.head = new THREE.Group();
    this.head.position.set(0, 0.52, 0.01);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.072, 0.11, 16), skinMat);
    neck.position.set(0, 0.01, -0.005);
    this.head.add(neck);

    const cranium = new THREE.Mesh(geos.head, skinMat);
    cranium.position.y = 0.185;
    cranium.castShadow = true;
    cranium.receiveShadow = true;
    this.head.add(cranium);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 12), skinMat);
      ear.scale.set(0.48, 1.05, 0.72);
      ear.position.set(side * 0.168, 0.178, -0.006);
      ear.rotation.z = side * -0.14;
      this.head.add(ear);
    });

    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xff8a7a,
      roughness: 0.65,
      transparent: true,
      opacity: 0.25,
    });
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 10), blushMat);
      cheek.scale.set(1.15, 0.72, 0.32);
      cheek.position.set(side * 0.088, 0.138, 0.152);
      cheek.rotation.y = side * 0.42;
      this.head.add(cheek);
    });

    const noseMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cfg.skinColor).lerp(new THREE.Color(0xff8c75), 0.22),
      roughness: 0.42,
      sheen: 0.3,
    });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 12), noseMat);
    nose.scale.set(1.0, 0.92, 1.18);
    nose.position.set(0, 0.162, 0.182);
    this.head.add(nose);

    const innerMouthMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const smileGroup = new THREE.Group();
    smileGroup.position.set(0, 0.095, 0.164);
    const smileArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.036, 0.008, 8, 16, Math.PI * 0.85),
      innerMouthMat
    );
    smileArc.rotation.z = Math.PI + Math.PI * 0.075;
    smileArc.position.y = 0.012;
    const smileTeeth = new THREE.Mesh(
      new THREE.TorusGeometry(0.034, 0.0055, 6, 14, Math.PI * 0.75),
      teethMat
    );
    smileTeeth.rotation.z = Math.PI + Math.PI * 0.125;
    smileTeeth.position.set(0, 0.015, 0.003);
    smileGroup.add(smileArc, smileTeeth);
    this.head.add(smileGroup);

    const scleraMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.08,
      clearcoat: 0.9,
    });
    const irisMat = new THREE.MeshPhysicalMaterial({
      color: cfg.irisColor ?? 0x2563eb,
      roughness: 0.18,
      clearcoat: 0.8,
    });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    [-1, 1].forEach((side) => {
      const eyeGroup = new THREE.Group();
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 14), scleraMat);
      sclera.scale.set(0.92, 1.08, 0.65);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.023, 14, 14), irisMat);
      iris.scale.set(1, 1.05, 0.48);
      iris.position.set(0, -0.001, 0.016);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 10), pupilMat);
      pupil.scale.set(1, 1, 0.45);
      pupil.position.set(0, -0.001, 0.023);

      const glintBig = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 8), glintMat);
      glintBig.position.set(0.007, 0.009, 0.027);
      const glintSmall = new THREE.Mesh(new THREE.SphereGeometry(0.003, 6, 6), glintMat);
      glintSmall.position.set(-0.006, -0.006, 0.027);

      const eyelid = new THREE.Mesh(
        new THREE.SphereGeometry(0.0385, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        skinMat
      );
      eyelid.scale.set(0.96, 1.1, 0.72);
      eyelid.rotation.x = -0.85;
      this.eyelids.push(eyelid);

      eyeGroup.add(sclera, iris, pupil, glintBig, glintSmall, eyelid);
      eyeGroup.position.set(side * 0.062, 0.198, 0.146);
      eyeGroup.rotation.y = side * 0.18;

      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0095, 0.044, 6, 10), hairMat);
      brow.rotation.z = Math.PI / 2 + side * -0.14;
      brow.position.set(side * 0.062, 0.252, 0.156);
      this.head.add(eyeGroup, brow);
    });

    if (cfg.hasMustache) {
      const beard = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 18, 12, 0, Math.PI * 2, Math.PI * 0.65, Math.PI * 0.32),
        hairMat
      );
      beard.scale.set(0.95, 0.92, 0.96);
      beard.position.set(0, 0.165, 0.018);
      this.head.add(beard);
    }

    if (cfg.hasGlasses && wardrobe.top !== 'jersey') {
      const rimMat = new THREE.MeshPhysicalMaterial({ color: 0x18181b, metalness: 0.7, roughness: 0.2 });
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0.22,
        roughness: 0.05,
        clearcoat: 1.0,
      });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.0055, 8, 20), rimMat);
        rim.position.set(side * 0.062, 0.198, 0.176);
        rim.rotation.y = side * 0.15;
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.041, 18), lensMat);
        lens.position.set(side * 0.062, 0.198, 0.176);
        lens.rotation.y = side * 0.15;
        this.head.add(rim, lens);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.006), rimMat);
      bridge.position.set(0, 0.204, 0.182);
      this.head.add(bridge);
    }

    if (cfg.hasSunglasses && wardrobe.top !== 'jersey') {
      const frameMat = new THREE.MeshPhysicalMaterial({ color: 0x09090b, metalness: 0.6, roughness: 0.2 });
      const shadeMat = new THREE.MeshPhysicalMaterial({
        color: 0x09090b,
        roughness: 0.1,
        metalness: 0.4,
        clearcoat: 1.0,
      });
      [-1, 1].forEach((side) => {
        const shade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.046, 0.016), shadeMat);
        shade.position.set(side * 0.062, 0.198, 0.178);
        shade.rotation.y = side * 0.16;
        this.head.add(shade);
      });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.014), frameMat);
      bar.position.set(0, 0.214, 0.182);
      this.head.add(bar);
    }

    this.addStylizedHeadgear(cfg, wardrobe, hairMat, secondaryMat, accentMat);
    this.torso.add(this.head);

    // 4. Arms (Short sleeve bare forearm for T-shirt/Jersey; long sleeve for Hoodie/Shirt/Suit)
    const shoulderGeo = new THREE.SphereGeometry(0.062, 14, 12);
    const elbowGeo = new THREE.SphereGeometry(0.044, 12, 10);
    const forearmMat = isShortSleeve ? skinMat : topMat;

    const buildArm = (side: -1 | 1) => {
      const upperArm = new THREE.Group();
      upperArm.position.set(side * 0.225 * scaleX, 0.425, 0);
      const shoulder = new THREE.Mesh(shoulderGeo, topMat);
      shoulder.castShadow = true;
      const ua = new THREE.Mesh(geos.upperArm, topMat);
      ua.castShadow = true;
      const cuff = new THREE.Mesh(
        new THREE.TorusGeometry(0.048, 0.011, 8, 16),
        isShortSleeve ? accentMat : topMat
      );
      cuff.rotation.x = Math.PI / 2;
      cuff.position.y = -0.225;

      const forearm = new THREE.Group();
      forearm.position.y = -0.24;
      const elbow = new THREE.Mesh(elbowGeo, forearmMat);
      const fa = new THREE.Mesh(geos.forearm, forearmMat);
      fa.castShadow = true;
      const wrist = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.038, 0.035, 12),
        wardrobe.top === 'shirt' || wardrobe.top === 'suit' ? whiteClothMat : accentMat
      );
      wrist.position.y = -0.195;
      const hand = this.createCartoonHand(side, skinMat);
      hand.position.y = -0.23;

      forearm.add(elbow, fa, wrist, hand);
      upperArm.add(shoulder, ua, cuff, forearm);
      this.torso.add(upperArm);
      return { upperArm, forearm };
    };

    const leftArm = buildArm(-1);
    this.leftUpperArm = leftArm.upperArm;
    this.leftForearm = leftArm.forearm;

    const rightArm = buildArm(1);
    this.rightUpperArm = rightArm.upperArm;
    this.rightForearm = rightArm.forearm;

    // 5. Legs (Jeans / Cargo w/ pockets / Joggers w/ stripes / Shorts w/ bare legs) + Footwear
    const hipBallGeo = new THREE.SphereGeometry(0.084, 14, 12);
    const kneeGeo = new THREE.SphereGeometry(0.064, 14, 12);
    const shinMat = isShorts ? skinMat : pantsMat;

    const buildLeg = (side: -1 | 1) => {
      const thighGroup = new THREE.Group();
      thighGroup.position.set(side * 0.105 * scaleX, -0.04, 0);
      const hipBall = new THREE.Mesh(hipBallGeo, pantsMat);
      const thighMesh = new THREE.Mesh(geos.thigh, pantsMat);
      thighMesh.castShadow = true;
      thighGroup.add(hipBall, thighMesh);

      if (wardrobe.pant === 'cargo') {
        const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.14, 0.11), pantsMat);
        cargoPocket.position.set(side * 0.075, -0.2, 0.01);
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.112), accentMat);
        flap.position.set(side * 0.075, -0.125, 0.01);
        thighGroup.add(cargoPocket, flap);
      } else if (wardrobe.pant === 'joggers') {
        const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.34, 0.025), accentMat);
        sideStripe.position.set(side * 0.072, -0.18, 0);
        thighGroup.add(sideStripe);
      }

      const shinGroup = new THREE.Group();
      shinGroup.position.y = -0.365;
      const knee = new THREE.Mesh(kneeGeo, shinMat);
      const shinMesh = new THREE.Mesh(geos.shin, shinMat);
      shinMesh.castShadow = true;
      shinGroup.add(knee, shinMesh);

      if (wardrobe.shoe === 'boots') {
        // Tall Combat Boot Shaft covering lower shin
        const bootShaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.062, 0.20, 16),
          shoeMat
        );
        bootShaft.position.y = -0.265;
        const bootStrap = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.01, 8, 16), goldMat);
        bootStrap.rotation.x = Math.PI / 2;
        bootStrap.position.y = -0.22;
        shinGroup.add(bootShaft, bootStrap);
      } else if (isShorts && wardrobe.top === 'jersey') {
        const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.056, 0.2, 16), topMat);
        sock.position.y = -0.265;
        shinGroup.add(sock);
      } else if (!isShorts) {
        if (wardrobe.pant === 'joggers') {
          const shinStripe = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.32, 0.022), accentMat);
          shinStripe.position.set(side * 0.06, -0.17, 0);
          shinGroup.add(shinStripe);
        }
        const ankleCuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 16), accentMat);
        ankleCuff.rotation.x = Math.PI / 2;
        ankleCuff.position.y = -0.335;
        shinGroup.add(ankleCuff);
      }

      const footGroup = new THREE.Group();
      footGroup.position.y = -0.365;
      footGroup.add(
        this.createFootwear(
          wardrobe.shoe,
          shoeMat,
          soleMat,
          whiteClothMat,
          accentMat,
          skinMat,
          geos.sneakerSole
        )
      );
      shinGroup.add(footGroup);
      thighGroup.add(shinGroup);
      this.pelvis.add(thighGroup);

      return { thighGroup, shinGroup, footGroup };
    };

    const leftLeg = buildLeg(-1);
    this.leftThigh = leftLeg.thighGroup;
    this.leftShin = leftLeg.shinGroup;
    this.leftFoot = leftLeg.footGroup;

    const rightLeg = buildLeg(1);
    this.rightThigh = rightLeg.thighGroup;
    this.rightShin = rightLeg.shinGroup;
    this.rightFoot = rightLeg.footGroup;
  }

  private createCartoonHand(side: -1 | 1, mat: THREE.Material): THREE.Group {
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), mat);
    palm.scale.set(0.75, 1.05, 1.05);
    palm.position.y = -0.025;
    palm.castShadow = true;

    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.022, 4, 8), mat);
    thumb.position.set(side * 0.014, -0.028, 0.032);
    thumb.rotation.x = 0.6;

    const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.028, 6, 10), mat);
    fingers.rotation.x = Math.PI / 2;
    fingers.position.set(0, -0.058, 0.008);

    hand.add(palm, thumb, fingers);
    return hand;
  }

  private createFootwear(
    shoeStyle: CharacterWardrobe['shoe'],
    shoeMat: THREE.Material,
    soleMat: THREE.Material,
    whiteRubberMat: THREE.Material,
    accentMat: THREE.Material,
    skinMat: THREE.Material,
    soleGeo: THREE.BufferGeometry
  ): THREE.Group {
    const shoe = new THREE.Group();

    if (shoeStyle === 'slippers' || shoeStyle === 'chappal') {
      // Realistic bare foot + toes + thick cushioned slipper/chappal sole
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.scale.set(1, 0.72, 1);
      sole.position.set(0, -0.072, 0);

      const bareFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.14, 8, 12), skinMat);
      bareFoot.rotation.x = Math.PI / 2;
      bareFoot.scale.set(1.12, 1, 0.62);
      bareFoot.position.set(0, -0.044, 0.068);
      bareFoot.castShadow = true;

      const toes = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skinMat);
      toes.scale.set(1.1, 0.55, 0.85);
      toes.position.set(0, -0.05, 0.155);

      shoe.add(sole, bareFoot, toes);

      if (shoeStyle === 'slippers') {
        // Wide padded slide slipper band across midfoot
        const slideBand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.066, 0.066, 0.095, 16, 1, false, -Math.PI * 0.55, Math.PI * 1.1),
          shoeMat
        );
        slideBand.rotation.x = Math.PI / 2;
        slideBand.rotation.z = Math.PI / 2;
        slideBand.scale.set(1, 1.05, 0.92);
        slideBand.position.set(0, -0.036, 0.065);
        shoe.add(slideBand);
      } else {
        // Classic V/Y-strap Chappal sandal
        [-1, 1].forEach((side) => {
          const strap = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.11, 4, 8), shoeMat);
          strap.position.set(side * 0.028, -0.026, 0.088);
          strap.rotation.set(1.22, side * 0.36, 0);
          shoe.add(strap);
        });
        const toePost = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 8), shoeMat);
        toePost.position.set(0, -0.046, 0.135);
        shoe.add(toePost);
      }

      return shoe;
    }

    // Enclosed Sneakers / Boots / Dress Shoes
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.068, 0.11, 16), shoeMat);
    collar.position.set(0, 0.012, -0.005);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.14, 8, 14), shoeMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(shoeStyle === 'shoes' ? 1.05 : 1.18, 1, shoeStyle === 'shoes' ? 0.72 : 0.85);
    upper.position.set(0, -0.042, 0.068);
    upper.castShadow = true;

    const sole = new THREE.Mesh(soleGeo, soleMat);
    sole.scale.set(1, shoeStyle === 'boots' ? 1.3 : 1, 1);
    sole.position.set(0, -0.072, 0);

    shoe.add(collar, upper, sole);

    if (shoeStyle === 'sneakers') {
      const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), whiteRubberMat);
      toeCap.scale.set(1.06, 0.65, 1.15);
      toeCap.position.set(0, -0.052, 0.158);

      const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.055, 0.022), accentMat);
      tongue.position.set(0, 0.005, 0.058);
      tongue.rotation.x = -0.45;
      shoe.add(toeCap, tongue);

      for (let i = 0; i < 3; i++) {
        const lace = new THREE.Mesh(new THREE.CapsuleGeometry(0.005, 0.048, 4, 6), whiteRubberMat);
        lace.rotation.z = Math.PI / 2;
        lace.position.set(0, -0.015 - i * 0.01, 0.095 + i * 0.024);
        shoe.add(lace);
      }
    }

    return shoe;
  }

  private addSculptedAnimatedHair(hairMat: THREE.Material): THREE.Group {
    const hair = new THREE.Group();

    const crown = new THREE.Mesh(
      new THREE.SphereGeometry(0.192, 20, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    crown.scale.set(0.98, 1.08, 1.02);
    crown.position.set(0, 0.195, -0.012);
    crown.castShadow = true;
    hair.add(crown);

    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 12), hairMat);
    backHair.scale.set(1.0, 0.9, 0.72);
    backHair.position.set(0, 0.165, -0.068);
    hair.add(backHair);

    const tufts = [
      { x: -0.065, y: 0.305, z: 0.105, rx: 0.55, rz: 0.38, s: 1.05 },
      { x: 0.0, y: 0.325, z: 0.115, rx: 0.65, rz: 0.05, s: 1.15 },
      { x: 0.068, y: 0.302, z: 0.102, rx: 0.52, rz: -0.38, s: 1.0 },
    ];
    tufts.forEach((t) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.042 * t.s, 0.11 * t.s, 10), hairMat);
      tuft.position.set(t.x, t.y, t.z);
      tuft.rotation.set(t.rx, 0, t.rz);
      hair.add(tuft);
    });

    return hair;
  }

  private addStylizedHeadgear(
    cfg: CharacterConfig,
    wardrobe: CharacterWardrobe,
    hairMat: THREE.Material,
    secondaryMat: THREE.Material,
    accentMat: THREE.Material
  ) {
    const baseHair = this.addSculptedAnimatedHair(hairMat);
    const hideCapForSuit = wardrobe.top === 'suit';

    if (!hideCapForSuit && cfg.accessory === 'cap') {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.196, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        secondaryMat
      );
      cap.scale.set(1.0, 1.06, 1.04);
      cap.position.set(0, 0.215, -0.008);
      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.16, 0.02, 18, 1, false, -0.82, 1.64),
        accentMat
      );
      brim.position.set(0, 0.238, 0.13);
      brim.rotation.x = 0.08;
      this.head.add(baseHair, cap, brim);
    } else if (!hideCapForSuit && cfg.accessory === 'headphones') {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.02, 10, 24, Math.PI), accentMat);
      band.position.y = 0.205;
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 16), accentMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.19, 0.185, 0);
      const cupR = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.045, 16), accentMat);
      cupR.rotation.z = Math.PI / 2;
      cupR.position.set(0.19, 0.185, 0);
      this.head.add(baseHair, band, cupL, cupR);
    } else if (cfg.accessory === 'headband') {
      const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.192, 0.192, 0.045, 20), accentMat);
      headband.position.set(0, 0.268, 0);
      this.head.add(baseHair, headband);
    } else if (cfg.accessory === 'flame_hair') {
      this.head.add(baseHair);
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.145, 10), hairMat);
        spike.position.set(i * 0.044, 0.355 - Math.abs(i) * 0.02, 0.02);
        spike.rotation.x = -0.25;
        spike.rotation.z = -i * 0.2;
        this.head.add(spike);
      }
    } else {
      this.head.add(baseHair);
    }
  }

  private buildGearAndAura(cfg: CharacterConfig) {
    this.hoverboard = new THREE.Group();
    this.hoverboard.position.y = 0.08;
    const deckMat = new THREE.MeshPhysicalMaterial({
      color: 0x111827,
      roughness: 0.22,
      metalness: 0.85,
      clearcoat: 0.7,
    });
    const glowMat = new THREE.MeshBasicMaterial({ color: cfg.glowColor });

    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 1.35), deckMat);
    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 14), deckMat);
    nose.position.z = 0.67;
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.055, 14), deckMat);
    tail.position.z = -0.67;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 1.38), glowMat);
    rim.name = 'glow';
    this.hoverboard.add(deck, nose, tail, rim);
    this.hoverboard.visible = false;
    this.group.add(this.hoverboard);

    this.jetpack = new THREE.Group();
    this.jetpack.position.set(0, 0.27, -0.2);
    const jetMat = new THREE.MeshPhysicalMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.2,
      clearcoat: 0.4,
    });
    const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 14), jetMat);
    tankL.position.x = -0.1;
    const tankR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.4, 14), jetMat);
    tankR.position.x = 0.1;
    const nozMat = new THREE.MeshBasicMaterial({ color: 0xff3d00 });
    const nozL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 12), nozMat);
    nozL.rotation.x = Math.PI;
    nozL.position.set(-0.1, -0.22, 0);
    const nozR = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.13, 12), nozMat);
    nozR.rotation.x = Math.PI;
    nozR.position.set(0.1, -0.22, 0);
    this.jetpack.add(tankL, tankR, nozL, nozR);
    this.jetpack.visible = false;
    this.torso.add(this.jetpack);

    this.superSprings = new THREE.Group();
    const spGeo = new THREE.TorusGeometry(0.08, 0.02, 8, 16);
    spGeo.rotateX(Math.PI / 2);
    const spMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const s1 = new THREE.Mesh(spGeo, spMat);
    s1.position.set(-0.105, 0.05, -0.04);
    const s2 = new THREE.Mesh(spGeo, spMat);
    s2.position.set(0.105, 0.05, -0.04);
    this.superSprings.add(s1, s2);
    this.superSprings.visible = false;
    this.group.add(this.superSprings);

    this.overdriveAura = new THREE.Group();
    this.overdriveAura.position.y = 1.0;
    const shield = new THREE.Mesh(
      new THREE.SphereGeometry(0.92, 18, 18),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2, wireframe: true })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.98, 0.035, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ring.rotation.x = Math.PI / 2;
    this.overdriveAura.add(shield, ring);
    this.overdriveAura.visible = false;
    this.group.add(this.overdriveAura);
  }

  private resetSecondaryJoints() {
    this.pelvis.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
    this.head.rotation.set(0, 0, 0);
    this.leftUpperArm.rotation.y = 0;
    this.leftUpperArm.rotation.z = -0.08;
    this.rightUpperArm.rotation.y = 0;
    this.rightUpperArm.rotation.z = 0.08;
    this.leftFoot.rotation.set(0, 0, 0);
    this.rightFoot.rotation.set(0, 0, 0);
  }

  private updateBlink(dt: number) {
    this.blinkTimer -= dt;
    let lidRotX = -0.92;
    if (this.blinkTimer <= 0) {
      const t = -this.blinkTimer;
      if (t < 0.16) {
        const blinkCurve = Math.sin((t / 0.16) * Math.PI);
        lidRotX = -0.92 + blinkCurve * 1.15;
      } else {
        this.blinkTimer = 2.4 + Math.random() * 2.2;
      }
    }
    for (let i = 0; i < this.eyelids.length; i++) {
      this.eyelids[i].rotation.x = lidRotX;
    }
  }

  public update(
    dt: number,
    speed: number,
    action: PlayerAction,
    laneOffsetRatio: number,
    isSneakers: boolean,
    isHoverboard: boolean,
    isJetpack: boolean,
    isOverdrive: boolean = false,
    groundElevation: number = 0
  ) {
    this.updateBlink(dt);

    this.hoverboard.visible = isHoverboard;
    this.jetpack.visible = isJetpack;
    this.superSprings.visible = isSneakers;
    this.overdriveAura.visible = isOverdrive;

    if (isOverdrive) {
      this.overdriveAura.rotation.y += dt * 6;
      this.overdriveAura.rotation.x += dt * 3;
    }

    const heightAboveGround = Math.max(0, this.group.position.y - groundElevation);
    this.contactShadow.position.y = -heightAboveGround + 0.03;
    const shadowScale = Math.max(0.35, 1.0 - heightAboveGround * 0.12);
    this.contactShadow.scale.set(shadowScale, 1, shadowScale);
    this.contactShadow.visible = action !== 'CRASH';

    const targetRoll = -laneOffsetRatio * 0.24;
    this.currentRollAngle += (targetRoll - this.currentRollAngle) * Math.min(dt * 12, 1);
    this.modelRoot.rotation.z = this.currentRollAngle;

    if (action === 'CRASH') {
      this.resetSecondaryJoints();
      this.modelRoot.rotation.x = Math.PI / 2.8;
      this.modelRoot.position.y = 0.28;
      this.leftUpperArm.rotation.x = -1.8;
      this.rightUpperArm.rotation.x = -1.8;
      this.leftForearm.rotation.x = -0.35;
      this.rightForearm.rotation.x = -0.35;
      this.leftThigh.rotation.x = -0.7;
      this.rightThigh.rotation.x = 0.4;
      this.leftShin.rotation.x = 0.45;
      this.rightShin.rotation.x = 0.45;
      return;
    }

    this.modelRoot.position.y = 0;

    if (isJetpack) {
      this.resetSecondaryJoints();
      this.modelRoot.rotation.x = -0.65;
      this.head.rotation.x = 0.42;
      this.leftUpperArm.rotation.x = -2.3;
      this.rightUpperArm.rotation.x = -2.3;
      this.leftForearm.rotation.x = -0.25;
      this.rightForearm.rotation.x = -0.25;
      this.leftThigh.rotation.x = 0.22;
      this.rightThigh.rotation.x = 0.22;
      this.leftShin.rotation.x = 0.28;
      this.rightShin.rotation.x = 0.28;
      this.leftFoot.rotation.x = 0.35;
      this.rightFoot.rotation.x = 0.35;
      return;
    }

    if (isHoverboard) {
      this.resetSecondaryJoints();
      this.modelRoot.rotation.x = 0;
      this.pelvis.rotation.y = 0.45;
      this.torso.rotation.y = -0.25;
      this.head.rotation.y = -0.2;
      this.leftThigh.rotation.x = -0.32;
      this.leftShin.rotation.x = 0.48;
      this.rightThigh.rotation.x = 0.22;
      this.rightShin.rotation.x = 0.35;
      this.leftUpperArm.rotation.x = 0.25;
      this.leftUpperArm.rotation.z = -0.35;
      this.rightUpperArm.rotation.x = -0.4;
      this.rightUpperArm.rotation.z = 0.35;
      this.leftForearm.rotation.x = -0.55;
      this.rightForearm.rotation.x = -0.55;
      this.hoverboard.rotation.z = this.currentRollAngle * 1.5;
      this.pelvis.position.y = 0.9 + Math.sin(Date.now() * 0.008) * 0.035;
      return;
    }

    if (action === 'SLIDE') {
      this.resetSecondaryJoints();
      this.pelvis.position.y = 0.42;
      this.modelRoot.rotation.x = 0.85;
      this.head.rotation.x = -0.55;
      this.leftThigh.rotation.x = -1.08;
      this.leftShin.rotation.x = 0.72;
      this.rightThigh.rotation.x = -1.25;
      this.rightShin.rotation.x = 0.22;
      this.leftUpperArm.rotation.x = 0.55;
      this.rightUpperArm.rotation.x = 0.55;
      this.leftForearm.rotation.x = -0.85;
      this.rightForearm.rotation.x = -0.85;
      return;
    }

    if (action === 'JUMP') {
      this.resetSecondaryJoints();
      this.modelRoot.rotation.x = -0.14;
      this.torso.rotation.y = -0.16;
      this.head.rotation.y = 0.16;
      this.pelvis.position.y = 0.86;
      this.leftThigh.rotation.x = -1.05;
      this.leftShin.rotation.x = 1.25;
      this.leftFoot.rotation.x = -0.25;
      this.rightThigh.rotation.x = 0.38;
      this.rightShin.rotation.x = 0.85;
      this.rightFoot.rotation.x = 0.28;
      this.leftUpperArm.rotation.x = -1.05;
      this.leftUpperArm.rotation.z = -0.18;
      this.rightUpperArm.rotation.x = 0.78;
      this.rightUpperArm.rotation.z = 0.18;
      this.leftForearm.rotation.x = -1.15;
      this.rightForearm.rotation.x = -0.95;
      return;
    }

    // Energetic 3D Animated Running Cycle
    const strideRate = 5.4 + Math.sqrt(Math.max(0, speed)) * 0.65;
    this.runCycleTime += dt * strideRate;

    const phiL = this.runCycleTime;
    const phiR = this.runCycleTime + Math.PI;
    const sinL = Math.sin(phiL);
    const cosL = Math.cos(phiL);
    const sinR = -sinL;
    const cosR = -cosL;

    this.modelRoot.rotation.x = -0.13;
    this.pelvis.position.y = 0.85 + 0.055 * Math.sin(phiL * 2 - 0.35);

    this.pelvis.rotation.y = 0.16 * sinL;
    this.pelvis.rotation.z = 0.04 * cosL;
    this.torso.rotation.y = -0.26 * sinL;
    this.torso.rotation.x = -0.05 - 0.03 * Math.abs(sinL);
    this.head.rotation.y = 0.1 * sinL;
    this.head.rotation.x = 0.14;

    this.leftThigh.rotation.x = -(0.68 * sinL + 0.13);
    this.rightThigh.rotation.x = -(0.68 * sinR + 0.13);

    this.leftShin.rotation.x = Math.max(
      0.2,
      0.66 + 0.48 * cosL - 0.28 * sinL + 0.14 * Math.cos(phiL * 2)
    );
    this.rightShin.rotation.x = Math.max(
      0.2,
      0.66 + 0.48 * cosR - 0.28 * sinR + 0.14 * Math.cos(phiR * 2)
    );

    this.leftFoot.rotation.x = -0.24 * sinL - 0.08;
    this.rightFoot.rotation.x = -0.24 * sinR - 0.08;

    this.leftUpperArm.rotation.x = 0.72 * sinL + 0.08;
    this.rightUpperArm.rotation.x = 0.72 * sinR + 0.08;
    this.leftUpperArm.rotation.z = -0.14;
    this.rightUpperArm.rotation.z = 0.14;
    this.leftUpperArm.rotation.y = Math.max(0, -sinL) * 0.22;
    this.rightUpperArm.rotation.y = -Math.max(0, sinL) * 0.22;

    this.leftForearm.rotation.x = -1.42 + 0.25 * sinL;
    this.rightForearm.rotation.x = -1.42 - 0.25 * sinL;
  }
}
