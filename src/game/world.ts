import * as THREE from 'three';
import { MapThemeId, PowerupType } from './types';
import { MAP_CONFIGS, MaterialManager } from './materials';
import {
  getRoadTexture,
  getCobblestoneTexture,
  getEuropeanFacadeTexture,
  getRoofTileTexture,
  getTrainGraffitiTexture,
  getCautionStripesTexture,
  getBillboardTexture,
} from './textures';

export const LANE_WIDTH = 2.4;
export const LANE_COORDS = [-LANE_WIDTH, 0, LANE_WIDTH];

export interface ObstacleInstance {
  type: 'HURDLE_LOW' | 'BARRIER_HIGH' | 'TRAIN_STATIC' | 'TRAIN_MOVING' | 'TRAIN_RAMP';
  lane: number;
  z: number;
  mesh: THREE.Group;
  speed?: number;
  length: number;
  height: number;
  passed: boolean;
  hasRamp?: boolean;
}

export interface CoinInstance {
  lane: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

export interface PowerupInstance {
  type: PowerupType;
  lane: number;
  x: number;
  y: number;
  z: number;
  mesh: THREE.Group;
  collected: boolean;
}

export class WorldManager {
  public group: THREE.Group;
  public theme: MapThemeId;
  private materials = MaterialManager.getInstance();

  private roadChunks: THREE.Mesh[] = [];
  private groundPlanes: THREE.Mesh[] = [];
  private roadChunkLength = 60;
  private roadChunkCount = 6;

  private sceneryObjects: THREE.Group[] = [];
  private horizonProp: THREE.Group | null = null;

  public obstacles: ObstacleInstance[] = [];
  public coins: CoinInstance[] = [];
  public powerups: PowerupInstance[] = [];

  private coinDiscGeo: THREE.CylinderGeometry;
  private coinRimGeo: THREE.TorusGeometry;
  private hurdleGeometry: THREE.BoxGeometry;
  private trainBodyGeometry: THREE.BoxGeometry;
  private rampGeometry: THREE.BufferGeometry;

  private nextSpawnZ = -48;
  private spawnInterval = 34;

  private isSkyFlightActive = false;
  private nextSkyCoinZ = 0;
  private skyCoinStep = 0;

  constructor(scene: THREE.Scene, theme: MapThemeId) {
    this.group = new THREE.Group();
    this.theme = theme;
    scene.add(this.group);

    this.coinDiscGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.1, 16);
    this.coinDiscGeo.rotateX(Math.PI / 2);
    this.coinRimGeo = new THREE.TorusGeometry(0.38, 0.06, 8, 18);

    this.hurdleGeometry = new THREE.BoxGeometry(2.1, 0.68, 0.32);
    this.trainBodyGeometry = new THREE.BoxGeometry(2.14, 2.55, 16.5);

    const rampWedge = new THREE.BufferGeometry();
    const rw = 2.1;
    const rh = 2.7;
    const rl = 5.2;
    const vertices = new Float32Array([
      -rw / 2, 0, rl / 2,
       rw / 2, 0, rl / 2,
       rw / 2, rh, -rl / 2,
      -rw / 2, 0, rl / 2,
       rw / 2, rh, -rl / 2,
      -rw / 2, rh, -rl / 2,
    ]);
    rampWedge.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    rampWedge.computeVertexNormals();
    const uvs = new Float32Array([
      0, 0, 1, 0, 1, 1,
      0, 0, 1, 1, 0, 1,
    ]);
    rampWedge.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.rampGeometry = rampWedge;

    this.initRoad();
    this.initInitialScenery();
    this.buildHorizonProp();
  }

  public setTheme(newTheme: MapThemeId) {
    this.theme = newTheme;

    this.roadChunks.forEach((c) => this.group.remove(c));
    this.roadChunks = [];
    this.groundPlanes.forEach((g) => this.group.remove(g));
    this.groundPlanes = [];

    this.sceneryObjects.forEach((obj) => this.group.remove(obj));
    this.sceneryObjects = [];
    if (this.horizonProp) {
      this.group.remove(this.horizonProp);
      this.horizonProp = null;
    }

    this.clearAll();
    this.initRoad();
    this.initInitialScenery();
    this.buildHorizonProp();
  }

  private buildHorizonProp() {
    const prop = new THREE.Group();
    if (this.theme === 'SUNSET_DESERT') {
      // Realistic warm golden sunset sun low over Mediterranean horizon
      const sunGeo = new THREE.SphereGeometry(22, 24, 24);
      const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe082, fog: false });
      const sun = new THREE.Mesh(sunGeo, sunMat);
      sun.position.set(0, 22, -210);
      prop.add(sun);
    } else if (this.theme === 'NEON_CITY') {
      // Realistic soft evening moon + distant Parisian cathedral spire silhouettes
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(12, 24, 24),
        new THREE.MeshBasicMaterial({ color: 0xfef3c7, fog: false })
      );
      moon.position.set(-28, 42, -215);
      prop.add(moon);
    } else {
      // Distant European Alpine mountain peaks
      const mtMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, fog: false });
      const snowMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, fog: false });
      [-45, 0, 48].forEach((mx, idx) => {
        const h = idx === 1 ? 38 : 30;
        const mt = new THREE.Mesh(new THREE.ConeGeometry(38, h, 8), mtMat);
        mt.position.set(mx, h / 2 - 2, -225);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(13, h * 0.35, 8), snowMat);
        cap.position.set(mx, h * 0.82 - 2, -225);
        prop.add(mt, cap);
      });
    }

    this.horizonProp = prop;
    this.group.add(prop);
  }

  private initRoad() {
    const config = MAP_CONFIGS[this.theme];
    const roadTex = getRoadTexture(this.theme);
    roadTex.repeat.set(1, 10);

    const roadGeo = new THREE.PlaneGeometry(10.0, this.roadChunkLength);
    roadGeo.rotateX(-Math.PI / 2);

    const terrainGeo = new THREE.PlaneGeometry(240, this.roadChunkLength);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: config.groundColor,
      roughness: 0.92,
      metalness: 0.04,
    });

    for (let i = 0; i < this.roadChunkCount; i++) {
      const zPos = -i * this.roadChunkLength + 20;

      const terrain = new THREE.Mesh(terrainGeo, terrainMat);
      terrain.position.set(0, -0.05, zPos);
      terrain.receiveShadow = true;
      this.groundPlanes.push(terrain);
      this.group.add(terrain);

      const roadMat = new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.78,
        metalness: 0.08,
      });

      const chunk = new THREE.Mesh(roadGeo, roadMat);
      chunk.position.set(0, 0, zPos);
      chunk.receiveShadow = true;
      this.roadChunks.push(chunk);
      this.group.add(chunk);

      this.addEuropeanSidewalkAndRails(chunk);
    }
  }

  private addEuropeanSidewalkAndRails(chunk: THREE.Mesh) {
    const config = MAP_CONFIGS[this.theme];

    // Wide European Cobblestone Sidewalks flanking both sides of the street
    const cobbleTex = getCobblestoneTexture();
    cobbleTex.repeat.set(1, 12);
    const sidewalkMat = new THREE.MeshStandardMaterial({
      map: cobbleTex,
      roughness: 0.88,
      metalness: 0.05,
    });

    const sidewalkGeo = new THREE.BoxGeometry(3.8, 0.28, this.roadChunkLength);
    const leftWalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    leftWalk.position.set(-6.9, 0.14, 0);
    leftWalk.receiveShadow = true;

    const rightWalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    rightWalk.position.set(6.9, 0.14, 0);
    rightWalk.receiveShadow = true;
    chunk.add(leftWalk, rightWalk);

    // Granite Curbstones
    const curbGeo = new THREE.BoxGeometry(0.32, 0.34, this.roadChunkLength);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    const leftCurb = new THREE.Mesh(curbGeo, curbMat);
    leftCurb.position.set(-5.05, 0.17, 0);
    const rightCurb = new THREE.Mesh(curbGeo, curbMat);
    rightCurb.position.set(5.05, 0.17, 0);
    chunk.add(leftCurb, rightCurb);

    // Realistic Brushed Steel Tramway Rails embedded along the 3 lanes
    const railGeo = new THREE.BoxGeometry(0.09, 0.09, this.roadChunkLength);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.88,
      roughness: 0.25,
    });

    [-2.4 - 0.72, -2.4 + 0.72, -0.72, 0.72, 2.4 - 0.72, 2.4 + 0.72].forEach((rx) => {
      const r = new THREE.Mesh(railGeo, railMat);
      r.position.set(rx, 0.045, 0);
      chunk.add(r);
    });

    // Weathered Wooden/Stone Tram Ties
    const tieGeo = new THREE.BoxGeometry(1.85, 0.035, 0.24);
    const tieMat = new THREE.MeshStandardMaterial({
      color: config.railTieColor,
      roughness: 0.9,
    });
    for (let z = -this.roadChunkLength / 2 + 1.5; z < this.roadChunkLength / 2; z += 3.0) {
      LANE_COORDS.forEach((lx) => {
        const tie = new THREE.Mesh(tieGeo, tieMat);
        tie.position.set(lx, 0.018, z);
        chunk.add(tie);
      });
    }

    // Cast-Iron European Street Lamps & Bollards every 20m
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.35 });
    const lampGlassMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    for (let z = -20; z <= 20; z += 20) {
      [-5.45, 5.45].forEach((px) => {
        const lamp = new THREE.Group();
        lamp.position.set(px, 0.28, z);

        // Fluted pedestal base
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.75, 8), ironMat);
        base.position.y = 0.375;
        // Post
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 3.8, 8), ironMat);
        post.position.y = 2.6;
        // Curved arm toward street
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), ironMat);
        arm.position.set(px > 0 ? -0.22 : 0.22, 4.45, 0);
        // Classic hexagonal lantern head
        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.38, 6), lampGlassMat);
        lantern.position.set(px > 0 ? -0.45 : 0.45, 4.28, 0);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), ironMat);
        cap.position.set(px > 0 ? -0.45 : 0.45, 4.55, 0);

        lamp.add(base, post, arm, lantern, cap);
        chunk.add(lamp);
      });
    }
  }

  private initInitialScenery() {
    for (let z = 20; z > -240; z -= 16) {
      this.spawnSceneryPair(z);
    }
  }

  private spawnSceneryPair(z: number) {
    const config = MAP_CONFIGS[this.theme];
    const isNight = this.theme === 'NEON_CITY';

    // Continuous European Townhouses on Left & Right Sidewalks
    [-12.5, 12.5].forEach((x, sideIdx) => {
      const building = this.createEuropeanTownhouse(x, z, sideIdx === 0 ? 1 : -1, isNight);
      this.group.add(building);
      this.sceneryObjects.push(building);
    });

    // Roadside Trees / Planters on sidewalk edge
    if (Math.round(Math.abs(z)) % 32 === 0) {
      [-6.8, 6.8].forEach((tx) => {
        const tree =
          config.sceneryType === 'desert'
            ? this.createMediterraneanTree(tx, z + 5)
            : config.sceneryType === 'sakura'
            ? this.createCherryBlossomTree(tx, z + 5)
            : this.createEuropeanBoulevardTree(tx, z + 5);
        this.group.add(tree);
        this.sceneryObjects.push(tree);
      });
    }

    // Overhead European Stone / Iron Railway Bridges & Arches
    if (Math.round(Math.abs(z)) % 64 === 0 && z < -20) {
      const arch =
        config.sceneryType === 'cyber'
          ? this.createParisianIronBridge(z)
          : config.sceneryType === 'desert'
          ? this.createSandstoneArch(z)
          : this.createEuropeanStoneArch(z);
      this.group.add(arch);
      this.sceneryObjects.push(arch);
    }
  }

  private createEuropeanTownhouse(
    x: number,
    z: number,
    facingDir: number, // +1 on left side (faces +X), -1 on right side (faces -X)
    isNight: boolean
  ): THREE.Group {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);

    // Authentic European architectural color palettes per map
    const wallPalettes =
      this.theme === 'NEON_CITY'
        ? ['#e6dec8', '#d8cfc0', '#cbd5e1', '#e2d4c0'] // Parisian Haussmann limestone
        : this.theme === 'SUNSET_DESERT'
        ? ['#f3d5b5', '#e6b89c', '#ead2ac', '#d99b78'] // Lisbon/Tuscany warm ochre & terracotta
        : ['#f5d0d6', '#d8f3dc', '#fef3c7', '#e0f2fe']; // Prague pastel Baroque

    const shutterPalettes = ['#1e293b', '#7f1d1d', '#14532d', '#78350f', '#1e3a8a'];
    const awningPalettes = ['#b91c1c', '#15803d', '#1d4ed8', '#b45309'];

    const variant = Math.floor(Math.random() * 12);
    const wallColor = wallPalettes[variant % wallPalettes.length];
    const shutterColor = shutterPalettes[variant % shutterPalettes.length];
    const awningColor = awningPalettes[variant % awningPalettes.length];

    const width = 7.4;
    const depth = 15.8; // Packed seamlessly along street like real European rowhouses
    const height = 13.5 + (variant % 4) * 2.2;

    const facadeTex = getEuropeanFacadeTexture(wallColor, shutterColor, isNight, variant);
    const wallMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: 0.8,
      metalness: 0.05,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Pitched European Mansard / Clay Tile Roof
    const roofColor =
      this.theme === 'NEON_CITY' ? '#334155' : this.theme === 'SUNSET_DESERT' ? '#9a3412' : '#b91c1c';
    const roofTex = getRoofTileTexture(roofColor);
    roofTex.repeat.set(3, 4);
    const roofMat = new THREE.MeshStandardMaterial({
      map: roofTex,
      roughness: 0.72,
      metalness: 0.1,
    });

    const roofHeight = 3.6;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(width * 0.85, roofHeight, 4), roofMat);
    roof.position.y = height + roofHeight / 2;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, depth / width);
    bGroup.add(roof);

    // Brick Chimney on roof
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 2.2, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.9 })
    );
    chimney.position.set(-facingDir * 1.2, height + 2.4, 3.0);
    bGroup.add(chimney);

    // Street-facing details (Awning, Iron Balconies, Cornice)
    const frontX = facingDir * (width / 2);

    // 3D Café Striped Awning on Ground Floor
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.12, 11.5),
      new THREE.MeshStandardMaterial({ color: awningColor, roughness: 0.85 })
    );
    awning.position.set(frontX + facingDir * 0.55, 3.8, 0);
    awning.rotation.z = -facingDir * 0.35;
    bGroup.add(awning);

    // 3D Wrought-Iron Juliette Balconies on 2nd & 3rd Floors
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe5dfd3, roughness: 0.85 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.35 });

    [6.4, 10.2].forEach((by) => {
      if (by < height - 1.5) {
        [-4.2, 0, 4.2].forEach((bz) => {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.14, 2.6), stoneMat);
          slab.position.set(frontX + facingDir * 0.25, by, bz);
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 2.55), ironMat);
          rail.position.set(frontX + facingDir * 0.5, by + 0.38, bz);
          bGroup.add(slab, rail);
        });
      }
    });

    // Occasional European Street Sign / Bistro Poster on upper facade
    if (variant % 3 === 0) {
      const sign = new THREE.Mesh(
        new THREE.PlaneGeometry(5.2, 2.5),
        new THREE.MeshBasicMaterial({
          map: getBillboardTexture(variant, this.theme),
        })
      );
      sign.position.set(frontX + facingDir * 0.08, height * 0.58, 0);
      sign.rotation.y = facingDir > 0 ? Math.PI / 2 : -Math.PI / 2;
      bGroup.add(sign);
    }

    return bGroup;
  }

  private createParisianIronBridge(z: number): THREE.Group {
    const arch = new THREE.Group();
    arch.position.set(0, 0, z);
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x263238, metalness: 0.78, roughness: 0.35 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 });

    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.4, 1.0), stoneMat);
    pL.position.set(-5.3, 3.2, 0);
    const pR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 6.4, 1.0), stoneMat);
    pR.position.set(5.3, 3.2, 0);

    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.9, 1.1), ironMat);
    beam.position.set(0, 6.1, 0);

    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.65, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 })
    );
    plaque.position.set(0, 6.1, 0.55);

    arch.add(pL, pR, beam, plaque);
    return arch;
  }

  private createSandstoneArch(z: number): THREE.Group {
    const arch = new THREE.Group();
    arch.position.set(0, 0, z);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6b08c, roughness: 0.9 });

    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 6.2, 12), stoneMat);
    p1.position.set(-5.3, 3.1, 0);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 6.2, 12), stoneMat);
    p2.position.set(5.3, 3.1, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(11.8, 1.1, 1.4), stoneMat);
    top.position.set(0, 6.0, 0);

    arch.add(p1, p2, top);
    return arch;
  }

  private createEuropeanStoneArch(z: number): THREE.Group {
    const arch = new THREE.Group();
    arch.position.set(0, 0, z);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });

    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.4, 0.9), stoneMat);
    p1.position.set(-5.3, 3.2, 0);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.4, 0.9), stoneMat);
    p2.position.set(5.3, 3.2, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.95, 1.0), trimMat);
    beam.position.set(0, 6.1, 0);

    arch.add(p1, p2, beam);
    return arch;
  }

  private createEuropeanBoulevardTree(x: number, z: number): THREE.Group {
    const tree = new THREE.Group();
    tree.position.set(x, 0.28, z);

    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.7, 0.35, 8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })
    );
    planter.position.y = 0.175;

    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8),
      new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9 })
    );
    trunk.position.y = 1.85;

    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8 });
    const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 10), foliageMat);
    crown1.position.y = 4.0;
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), foliageMat);
    crown2.position.set(0.6, 4.3, 0.4);

    tree.add(planter, trunk, crown1, crown2);
    return tree;
  }

  private createMediterraneanTree(x: number, z: number): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, 0.28, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.3, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: 0x6d4c41, roughness: 0.9 })
    );
    trunk.position.y = 1.8;
    g.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0x388e3c, roughness: 0.75 });
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leafGeo = new THREE.ConeGeometry(0.6, 2.6, 5);
      leafGeo.rotateX(Math.PI / 2.6);
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.cos(ang) * 0.35, 3.6, Math.sin(ang) * 0.35);
      leaf.rotation.y = ang;
      g.add(leaf);
    }
    return g;
  }

  private createCherryBlossomTree(x: number, z: number): THREE.Group {
    const tree = new THREE.Group();
    tree.position.set(x, 0.28, z);
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.32, 3.5, 8),
      new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.85 })
    );
    trunk.position.y = 1.75;
    tree.add(trunk);

    const blossomMat = new THREE.MeshStandardMaterial({
      color: 0xf48fb1,
      roughness: 0.7,
    });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(1.65, 10, 10), blossomMat);
    b1.position.set(0, 3.9, 0);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), blossomMat);
    b2.position.set(0.8, 4.2, -0.4);
    tree.add(b1, b2);
    return tree;
  }

  public update(
    playerZ: number,
    dt: number,
    playerX: number,
    playerY: number,
    isMagnet: boolean,
    skyRemainingDist: number = 0
  ) {
    for (let i = 0; i < this.roadChunks.length; i++) {
      const chunk = this.roadChunks[i];
      const ground = this.groundPlanes[i];
      if (chunk.position.z > playerZ + 45) {
        chunk.position.z -= this.roadChunkLength * this.roadChunkCount;
        if (ground) ground.position.z = chunk.position.z;
      }
    }

    if (this.horizonProp) {
      this.horizonProp.position.z = playerZ;
    }

    for (let i = this.sceneryObjects.length - 1; i >= 0; i--) {
      const obj = this.sceneryObjects[i];
      if (obj.position.z > playerZ + 45) {
        this.group.remove(obj);
        this.sceneryObjects.splice(i, 1);
      }
    }

    const lastSceneryZ =
      this.sceneryObjects.length > 0
        ? this.sceneryObjects[this.sceneryObjects.length - 1].position.z
        : playerZ - 200;
    if (lastSceneryZ > playerZ - 230) {
      this.spawnSceneryPair(lastSceneryZ - 16);
    }

    this.obstacles.forEach((obs) => {
      if (obs.type === 'TRAIN_MOVING' && obs.speed) {
        obs.z += obs.speed * dt;
        obs.mesh.position.z = obs.z;
      }
    });

    this.coins.forEach((coin) => {
      if (!coin.collected) {
        coin.mesh.rotation.y += dt * 3.8;
        if (isMagnet) {
          const dx = playerX - coin.x;
          const dy = playerY + 0.8 - coin.y;
          const dz = playerZ - coin.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          if (distSq < 28 * 28) {
            const pullSpeed = 20 * dt;
            coin.x += dx * pullSpeed;
            coin.y += dy * pullSpeed;
            coin.z += dz * pullSpeed;
            coin.mesh.position.set(coin.x, coin.y, coin.z);
          }
        }
      }
    });

    this.powerups.forEach((pw) => {
      if (!pw.collected) {
        pw.mesh.rotation.y += dt * 2.8;
        pw.mesh.position.y = pw.y + Math.sin(Date.now() * 0.005) * 0.16;
      }
    });

    // Spawn continuous 3-lane sky coins (Left, Middle, Right) for entire flight duration
    if (skyRemainingDist > 2) {
      if (!this.isSkyFlightActive) {
        this.isSkyFlightActive = true;
        this.nextSkyCoinZ = playerZ - 8;
        this.skyCoinStep = 0;
      }

      const landingZ = playerZ - skyRemainingDist;
      const skyHorizonZ = Math.max(playerZ - 135, landingZ + 4);

      while (this.nextSkyCoinZ > skyHorizonZ) {
        const distToLand = this.nextSkyCoinZ - landingZ;
        let skyY = 8.2 + Math.sin(this.skyCoinStep * 0.45) * 0.35;

        // Smooth climb-in arc at takeoff and smooth descent arc near landing
        if (this.skyCoinStep === 0) skyY = 5.4;
        else if (this.skyCoinStep === 1) skyY = 6.7;
        else if (this.skyCoinStep === 2) skyY = 7.7;
        else if (distToLand < 12) {
          const descentRatio = Math.max(0, distToLand / 12);
          skyY = 4.6 + (8.2 - 4.6) * descentRatio;
        }

        [-1, 0, 1].forEach((lane) => {
          const x = LANE_COORDS[lane + 1];
          const coinMesh = this.createCoinMesh();
          coinMesh.position.set(x, skyY, this.nextSkyCoinZ);
          this.group.add(coinMesh);
          this.coins.push({
            lane,
            x,
            y: skyY,
            z: this.nextSkyCoinZ,
            mesh: coinMesh,
            collected: false,
          });
        });

        this.nextSkyCoinZ -= 3.2;
        this.skyCoinStep++;
      }
    } else {
      this.isSkyFlightActive = false;
    }

    this.cleanupPassedEntities(playerZ);
    while (this.nextSpawnZ > playerZ - 210) {
      this.spawnNextTrackSegment(this.nextSpawnZ);
      this.nextSpawnZ -= this.spawnInterval;
    }
  }

  private cleanupPassedEntities(playerZ: number) {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      if (obs.z > playerZ + 28) {
        this.group.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (c.z > playerZ + 20 || c.collected) {
        this.group.remove(c.mesh);
        this.coins.splice(i, 1);
      }
    }
    for (let i = this.powerups.length - 1; i >= 0; i--) {
      const p = this.powerups[i];
      if (p.z > playerZ + 20 || p.collected) {
        this.group.remove(p.mesh);
        this.powerups.splice(i, 1);
      }
    }
  }

  private spawnNextTrackSegment(spawnZ: number) {
    const pattern = Math.floor(Math.random() * 6);

    switch (pattern) {
      case 0:
        this.spawnTrain(1, spawnZ, false);
        this.spawnCoinRow(1, spawnZ, 5, 3.3);
        this.spawnHurdle(-1, spawnZ + 6);
        this.spawnCoinArc(-1, spawnZ + 6);
        if (Math.random() > 0.45) this.spawnPowerup(0, spawnZ - 6, 'ENERGY_BOLT');
        break;

      case 1:
        this.spawnTrain(0, spawnZ, true);
        this.spawnCoinRow(0, spawnZ, 6, 3.3);
        this.spawnHighBarrier(-1, spawnZ - 8);
        this.spawnHighBarrier(1, spawnZ + 4);
        break;

      case 2: {
        const safeLane = Math.floor(Math.random() * 3) - 1;
        [-1, 0, 1].forEach((lane) => {
          if (lane !== safeLane) {
            if (Math.random() > 0.5) {
              this.spawnHurdle(lane, spawnZ);
              this.spawnCoinArc(lane, spawnZ);
            } else {
              this.spawnHighBarrier(lane, spawnZ);
            }
          } else {
            this.spawnCoinRow(lane, spawnZ, 5, 0.85);
            if (Math.random() > 0.55) {
              this.spawnPowerup(lane, spawnZ - 12);
            }
          }
        });
        break;
      }

      case 3: {
        const movingLane = Math.random() > 0.5 ? -1 : 1;
        this.spawnMovingTrain(movingLane, spawnZ);
        this.spawnCoinRow(-movingLane, spawnZ, 6, 0.85);
        this.spawnHurdle(0, spawnZ + 4);
        if (Math.random() > 0.4) this.spawnPowerup(-movingLane, spawnZ - 15, 'ENERGY_BOLT');
        break;
      }

      case 4:
        this.spawnHurdle(-1, spawnZ + 8);
        this.spawnCoinArc(-1, spawnZ + 8);
        this.spawnHighBarrier(0, spawnZ);
        this.spawnHurdle(1, spawnZ - 8);
        this.spawnCoinArc(1, spawnZ - 8);
        if (Math.random() > 0.5) this.spawnPowerup(0, spawnZ - 12);
        break;

      case 5:
      default: {
        const openLane = Math.floor(Math.random() * 3) - 1;
        [-1, 0, 1].forEach((lane) => {
          if (lane !== openLane) {
            this.spawnTrain(lane, spawnZ, Math.random() > 0.5);
            this.spawnCoinRow(lane, spawnZ, 4, 3.3);
          } else {
            this.spawnCoinRow(lane, spawnZ, 6, 0.85);
            if (Math.random() > 0.45) {
              this.spawnPowerup(lane, spawnZ);
            }
          }
        });
        break;
      }
    }
  }

  public spawnHurdle(lane: number, z: number) {
    const x = LANE_COORDS[lane + 1];
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });
    const barMat = new THREE.MeshStandardMaterial({
      map: getCautionStripesTexture(),
      roughness: 0.45,
    });

    const hurdleBar = new THREE.Mesh(this.hurdleGeometry, barMat);
    hurdleBar.position.y = 0.5;
    hurdleBar.castShadow = true;

    const legGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.85, 8);
    const legL = new THREE.Mesh(legGeo, postMat);
    legL.position.set(-0.95, 0.42, 0);
    const legR = new THREE.Mesh(legGeo, postMat);
    legR.position.set(0.95, 0.42, 0);

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const bL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), beaconMat);
    bL.position.set(-0.95, 0.9, 0);
    const bR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), beaconMat);
    bR.position.set(0.95, 0.9, 0);

    group.add(hurdleBar, legL, legR, bL, bR);
    this.group.add(group);

    this.obstacles.push({
      type: 'HURDLE_LOW',
      lane,
      z,
      mesh: group,
      length: 0.5,
      height: 0.85,
      passed: false,
    });
  }

  public spawnHighBarrier(lane: number, z: number) {
    const x = LANE_COORDS[lane + 1];
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const metalMat = new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.85, roughness: 0.3 });
    const bannerMat = new THREE.MeshStandardMaterial({
      map: getCautionStripesTexture(),
      roughness: 0.35,
    });

    const postGeo = new THREE.BoxGeometry(0.18, 3.2, 0.22);
    const postL = new THREE.Mesh(postGeo, metalMat);
    postL.position.set(-1.0, 1.6, 0);
    const postR = new THREE.Mesh(postGeo, metalMat);
    postR.position.set(1.0, 1.6, 0);

    const overheadBar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.82, 0.34), bannerMat);
    overheadBar.position.set(0, 1.92, 0);
    overheadBar.castShadow = true;

    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), beaconMat);
    b1.position.set(-1.0, 3.25, 0);
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), beaconMat);
    b2.position.set(1.0, 3.25, 0);

    group.add(postL, postR, overheadBar, b1, b2);
    this.group.add(group);

    this.obstacles.push({
      type: 'BARRIER_HIGH',
      lane,
      z,
      mesh: group,
      length: 0.5,
      height: 2.3,
      passed: false,
    });
  }

  public spawnTrain(lane: number, z: number, hasRamp = false) {
    const x = LANE_COORDS[lane + 1];
    const trainGroup = this.createTrainModel(hasRamp);
    trainGroup.position.set(x, 0, z);
    this.group.add(trainGroup);

    this.obstacles.push({
      type: hasRamp ? 'TRAIN_RAMP' : 'TRAIN_STATIC',
      lane,
      z,
      mesh: trainGroup,
      length: 18,
      height: 2.7,
      passed: false,
      hasRamp,
    });
  }

  public spawnMovingTrain(lane: number, z: number) {
    const x = LANE_COORDS[lane + 1];
    const trainGroup = this.createTrainModel(false);
    trainGroup.position.set(x, 0, z);
    this.group.add(trainGroup);

    this.obstacles.push({
      type: 'TRAIN_MOVING',
      lane,
      z,
      mesh: trainGroup,
      speed: 5.5,
      length: 18,
      height: 2.7,
      passed: false,
    });
  }

  private createTrainModel(hasRamp: boolean): THREE.Group {
    const train = new THREE.Group();
    const config = MAP_CONFIGS[this.theme];

    const trainMat = new THREE.MeshStandardMaterial({
      color: config.trainColors[0],
      roughness: 0.35,
      metalness: 0.65,
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: config.trainColors[1],
      roughness: 0.32,
      metalness: 0.55,
    });

    const body = new THREE.Mesh(this.trainBodyGeometry, trainMat);
    body.position.y = 1.52;
    body.castShadow = true;
    body.receiveShadow = true;
    train.add(body);

    const roofCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 1.06, 16.5, 10, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: config.trainColors[2], roughness: 0.38, metalness: 0.7 })
    );
    roofCrown.rotation.z = Math.PI / 2;
    roofCrown.rotation.y = Math.PI / 2;
    roofCrown.scale.set(1, 0.35, 1);
    roofCrown.position.y = 2.78;
    train.add(roofCrown);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.12, 2.45, 1.5), accentMat);
    cab.position.set(0, 1.48, 8.85);
    cab.castShadow = true;
    train.add(cab);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 0.82, 0.16),
      new THREE.MeshPhysicalMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.1 })
    );
    windshield.position.set(0, 1.95, 9.56);
    train.add(windshield);

    const bumper = new THREE.Mesh(
      new THREE.BoxGeometry(2.22, 0.28, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x37474f, metalness: 0.85, roughness: 0.3 })
    );
    bumper.position.set(0, 0.32, 9.55);
    train.add(bumper);

    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 2.05, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.9, roughness: 0.25 });
    [-6.5, -4.5, 4.5, 6.5].forEach((wz) => {
      const wheel = new THREE.Mesh(wheelGeo, wheelMat);
      wheel.position.set(0, 0.32, wz);
      train.add(wheel);
    });

    const decalGeo = new THREE.PlaneGeometry(15.6, 2.2);
    const decalMat = new THREE.MeshBasicMaterial({
      map: getTrainGraffitiTexture(this.theme, Math.floor(Math.random() * 6)),
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const leftDecal = new THREE.Mesh(decalGeo, decalMat);
    leftDecal.position.set(-1.08, 1.5, 0);
    leftDecal.rotation.y = -Math.PI / 2;
    const rightDecal = new THREE.Mesh(decalGeo, decalMat);
    rightDecal.position.set(1.08, 1.5, 0);
    rightDecal.rotation.y = Math.PI / 2;
    train.add(leftDecal, rightDecal);

    const lightGeo = new THREE.SphereGeometry(0.2, 12, 12);
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfffde7 });
    const lightL = new THREE.Mesh(lightGeo, lightMat);
    lightL.position.set(-0.72, 0.95, 9.58);
    const lightR = new THREE.Mesh(lightGeo, lightMat);
    lightR.position.set(0.72, 0.95, 9.58);
    train.add(lightL, lightR);

    const acGeo = new THREE.BoxGeometry(1.3, 0.32, 2.6);
    const acMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });
    const ac1 = new THREE.Mesh(acGeo, acMat);
    ac1.position.set(0, 2.95, 3.2);
    const ac2 = new THREE.Mesh(acGeo, acMat);
    ac2.position.set(0, 2.95, -3.2);
    train.add(ac1, ac2);

    if (hasRamp) {
      const rampMat = new THREE.MeshStandardMaterial({
        map: getCautionStripesTexture(),
        roughness: 0.45,
      });
      const ramp = new THREE.Mesh(this.rampGeometry, rampMat);
      ramp.position.set(0, 0, 9.2);
      train.add(ramp);
    }

    return train;
  }

  public spawnCoinRow(lane: number, startZ: number, count = 5, y = 0.85) {
    const x = LANE_COORDS[lane + 1];
    for (let i = 0; i < count; i++) {
      const z = startZ - i * 2.3;
      const coinMesh = this.createCoinMesh();
      coinMesh.position.set(x, y, z);
      this.group.add(coinMesh);

      this.coins.push({ lane, x, y, z, mesh: coinMesh, collected: false });
    }
  }

  public spawnCoinArc(lane: number, centerZ: number) {
    const x = LANE_COORDS[lane + 1];
    const offsets = [-3.6, -1.8, 0, 1.8, 3.6];
    const heights = [0.85, 1.8, 2.5, 1.8, 0.85];

    offsets.forEach((oz, idx) => {
      const z = centerZ + oz;
      const y = heights[idx];
      const coinMesh = this.createCoinMesh();
      coinMesh.position.set(x, y, z);
      this.group.add(coinMesh);

      this.coins.push({ lane, x, y, z, mesh: coinMesh, collected: false });
    });
  }

  private createCoinMesh(): THREE.Group {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(this.coinDiscGeo, this.materials.goldCoinMaterial);
    const rim = new THREE.Mesh(this.coinRimGeo, this.materials.coinEdgeMaterial);
    g.add(disc, rim);
    return g;
  }

  public spawnPowerup(lane: number, z: number, forcedType?: PowerupType) {
    const x = LANE_COORDS[lane + 1];
    const types: PowerupType[] = ['HOVERBOARD', 'MAGNET', 'SNEAKERS', 'JETPACK', 'MULTIPLIER', 'ENERGY_BOLT'];
    const type = forcedType || types[Math.floor(Math.random() * types.length)];

    const group = new THREE.Group();
    group.position.set(x, 1.25, z);

    let color = 0x00f0ff;
    if (type === 'MAGNET') color = 0xff1744;
    if (type === 'SNEAKERS') color = 0xffd600;
    if (type === 'JETPACK') color = 0xff5722;
    if (type === 'MULTIPLIER') color = 0x00e676;
    if (type === 'ENERGY_BOLT') color = 0x00e5ff;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.58, 0.055, 8, 20),
      new THREE.MeshBasicMaterial({ color })
    );
    ring.rotation.x = Math.PI / 4;
    group.add(ring);

    const coreMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.4,
    });

    if (type === 'ENERGY_BOLT') {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), coreMat);
      crystal.scale.set(0.8, 1.35, 0.8);
      group.add(crystal);
    } else if (type === 'MAGNET') {
      const mag = new THREE.Mesh(
        new THREE.TorusGeometry(0.3, 0.1, 8, 14, Math.PI),
        new THREE.MeshStandardMaterial({ color: 0xff1744, metalness: 0.6, roughness: 0.2 })
      );
      mag.rotation.z = Math.PI;
      group.add(mag);
    } else if (type === 'MULTIPLIER') {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), coreMat);
      group.add(star);
    } else {
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), coreMat);
      cube.rotation.set(0.4, 0.4, 0);
      group.add(cube);
    }

    this.group.add(group);

    this.powerups.push({
      type,
      lane,
      x,
      y: 1.25,
      z,
      mesh: group,
      collected: false,
    });
  }

  public clearAll() {
    this.obstacles.forEach((obs) => this.group.remove(obs.mesh));
    this.obstacles = [];

    this.coins.forEach((c) => this.group.remove(c.mesh));
    this.coins = [];

    this.powerups.forEach((p) => this.group.remove(p.mesh));
    this.powerups = [];

    this.nextSpawnZ = -48;
    this.isSkyFlightActive = false;
    this.nextSkyCoinZ = 0;
    this.skyCoinStep = 0;
  }
}
