import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CharacterId,
  CharacterWardrobe,
  GameState,
  MapThemeId,
  PlayerAction,
  PlayerStats,
  PowerupType,
  WardrobeSlot,
} from './types';
import { MAP_CONFIGS } from './materials';
import {
  CHARACTERS,
  DEFAULT_WARDROBE,
  getCharacterConfig,
  getWardrobeItemMeta,
  getWardrobeKey,
} from './charactersData';
import { RunningBoyCharacter } from './character';
import { WorldManager, LANE_WIDTH, LANE_COORDS } from './world';
import { ParticleManager } from './particles';
import { sound } from './audio';
import { admob } from './admob';

export interface EngineCallbacks {
  onStatsUpdate: (stats: PlayerStats) => void;
  onStateChange: (state: GameState) => void;
  onPowerupUpdate: (activePowerups: { type: PowerupType; remaining: number; max: number }[]) => void;
}

export class GameEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;

  // Game Systems
  private boy: RunningBoyCharacter;
  private world: WorldManager;
  private particles: ParticleManager;
  private dirLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // Runtime State
  public state: GameState = 'TITLE';
  public theme: MapThemeId = 'NEON_CITY';
  private callbacks: EngineCallbacks;

  // Player Kinematics (Calm, responsive starting pace)
  private lane: number = 0;
  private currentX: number = 0;
  private targetX: number = 0;
  private y: number = 0;
  private vy: number = 0;
  private z: number = 0;
  private speed: number = 11.5;
  private baseSpeed: number = 11.5;
  private tierMultiplier: number = 1.0;
  private runElapsed: number = 0;
  private gravity: number = -36;
  private action: PlayerAction = 'RUN';
  private isGrounded: boolean = true;
  private groundY: number = 0;

  // Action timers
  private slideTimer: number = 0;
  private slideDuration: number = 0.75;

  // Powerup & Energy timers
  private hoverboardTimer: number = 0;
  private magnetTimer: number = 0;
  private sneakersTimer: number = 0;
  private jetpackTimer: number = 0;
  private multiplierTimer: number = 0;
  private overdriveTimer: number = 0;
  private energy: number = 0; // 0 to 100

  // Player Stats & Inventory
  private score: number = 0;
  private coins: number = 0;
  private highestCoins: number = 0;
  private distance: number = 0;
  private highScore: number = 0;
  private totalCoins: number = 0;
  private hoverboardStock: number = 3;
  private energyDrinkStock: number = 2;
  private batteryStock: number = 1;
  private jetpackStock: number = 1;
  private selectedCharacter: CharacterId = 'kairo';
  private unlockedCharacters: CharacterId[] = ['kairo'];
  private selectedWardrobes: Record<string, CharacterWardrobe> = {
    kairo: { ...DEFAULT_WARDROBE },
  };
  private unlockedWardrobeItems: string[] = [
    getWardrobeKey('kairo', 'top', 'hoodie'),
    getWardrobeKey('kairo', 'pant', 'jeans'),
    getWardrobeKey('kairo', 'shoe', 'sneakers'),
  ];
  private scoreMultiplier: number = 1;

  // Camera Shake & FX
  private cameraShakeIntensity: number = 0;
  private isSoftwareGl: boolean = false;
  private frameId: number = 0;
  private lastTime: number = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.loadSavedData();

    // 1. Detect Software WebGL
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Setup Three.js Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    // 3. Scene & Camera
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, container.clientWidth / container.clientHeight, 0.1, 400);

    // 4. Studio Environment & 3-Point Lighting Rig
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.pmremGenerator.dispose();

    const config = MAP_CONFIGS[this.theme];
    this.scene.background = new THREE.Color(config.skyColor);
    this.scene.fog = new THREE.Fog(config.fogColor, config.fogNear, config.fogFar);

    this.hemiLight = new THREE.HemisphereLight(config.sunColor, config.ambientColor, 1.25);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(config.sunColor, 2.1);
    this.dirLight.position.set(14, 26, 15);
    this.dirLight.castShadow = !this.isSoftwareGl;
    if (!this.isSoftwareGl) {
      this.dirLight.shadow.mapSize.width = 1024;
      this.dirLight.shadow.mapSize.height = 1024;
      this.dirLight.shadow.bias = -0.0005;
      this.dirLight.shadow.normalBias = 0.02;
      this.dirLight.shadow.camera.near = 1;
      this.dirLight.shadow.camera.far = 75;
      this.dirLight.shadow.camera.left = -16;
      this.dirLight.shadow.camera.right = 16;
      this.dirLight.shadow.camera.top = 16;
      this.dirLight.shadow.camera.bottom = -16;
    }
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight(0xffffff, 0.7);
    this.rimLight.position.set(-10, 12, -16);
    this.scene.add(this.rimLight);

    // 5. Game Subsystems
    this.boy = new RunningBoyCharacter(
      this.selectedCharacter,
      this.getSelectedWardrobe(this.selectedCharacter)
    );
    this.scene.add(this.boy.group);

    this.world = new WorldManager(this.scene, this.theme);

    this.particles = new ParticleManager();
    this.scene.add(this.particles.points);

    window.addEventListener('resize', this.onResize);

    this.lastTime = performance.now();
    this.tick = this.tick.bind(this);
    this.frameId = requestAnimationFrame(this.tick);

    this.notifyStats();
  }

  private loadSavedData() {
    try {
      this.highScore = parseInt(localStorage.getItem('runingboy_high_score') || '0', 10);
      this.highestCoins = parseInt(localStorage.getItem('runingboy_highest_coins') || '0', 10);
      this.totalCoins = parseInt(localStorage.getItem('runingboy_coins') || '500', 10);
      this.hoverboardStock = parseInt(localStorage.getItem('runingboy_boards') || '3', 10);
      this.energyDrinkStock = parseInt(localStorage.getItem('runingboy_drinks') || '2', 10);
      this.batteryStock = parseInt(localStorage.getItem('runingboy_batteries') || '1', 10);
      this.jetpackStock = parseInt(localStorage.getItem('runingboy_jetpacks') || '1', 10);

      const validIds = new Set<string>(CHARACTERS.map((c) => c.id));
      const savedChar = localStorage.getItem('runingboy_char');
      if (savedChar && validIds.has(savedChar)) {
        this.selectedCharacter = savedChar as CharacterId;
      } else {
        this.selectedCharacter = 'kairo';
      }

      const savedUnlocked = localStorage.getItem('runingboy_unlocked');
      if (savedUnlocked) {
        const parsed = JSON.parse(savedUnlocked);
        if (Array.isArray(parsed)) {
          const filtered = parsed.filter((id): id is CharacterId => validIds.has(id));
          if (!filtered.includes('kairo')) filtered.unshift('kairo');
          this.unlockedCharacters = filtered;
        }
      }
      if (!this.unlockedCharacters.includes(this.selectedCharacter)) {
        this.selectedCharacter = 'kairo';
      }

      const savedWardrobes = localStorage.getItem('runingboy_selected_wardrobes');
      if (savedWardrobes) {
        const parsed = JSON.parse(savedWardrobes);
        if (parsed && typeof parsed === 'object') {
          this.selectedWardrobes = parsed;
        }
      }

      const savedUnlockedWardrobe = localStorage.getItem('runingboy_unlocked_wardrobe_items');
      if (savedUnlockedWardrobe) {
        const parsed = JSON.parse(savedUnlockedWardrobe);
        if (Array.isArray(parsed)) {
          this.unlockedWardrobeItems = parsed;
        }
      }
      this.unlockedCharacters.forEach((charId) => {
        this.ensureDefaultWardrobeUnlocked(charId);
      });
    } catch {
      // Ignore storage errors
    }
  }

  private ensureDefaultWardrobeUnlocked(charId: CharacterId) {
    const defaults: [WardrobeSlot, string][] = [
      ['top', 'hoodie'],
      ['pant', 'jeans'],
      ['shoe', 'sneakers'],
    ];
    defaults.forEach(([slot, item]) => {
      const k = getWardrobeKey(charId, slot, item);
      if (!this.unlockedWardrobeItems.includes(k)) {
        this.unlockedWardrobeItems.push(k);
      }
    });
    if (!this.selectedWardrobes[charId]) {
      this.selectedWardrobes[charId] = { ...DEFAULT_WARDROBE };
    }
  }

  private getSelectedWardrobe(id: CharacterId): CharacterWardrobe {
    return this.selectedWardrobes[id] || { ...DEFAULT_WARDROBE };
  }

  private saveStats() {
    try {
      localStorage.setItem('runingboy_high_score', this.highScore.toString());
      localStorage.setItem('runingboy_highest_coins', this.highestCoins.toString());
      localStorage.setItem('runingboy_coins', this.totalCoins.toString());
      localStorage.setItem('runingboy_boards', this.hoverboardStock.toString());
      localStorage.setItem('runingboy_drinks', this.energyDrinkStock.toString());
      localStorage.setItem('runingboy_batteries', this.batteryStock.toString());
      localStorage.setItem('runingboy_jetpacks', this.jetpackStock.toString());
      localStorage.setItem('runingboy_char', this.selectedCharacter);
      localStorage.setItem('runingboy_unlocked', JSON.stringify(this.unlockedCharacters));
      localStorage.setItem('runingboy_selected_wardrobes', JSON.stringify(this.selectedWardrobes));
      localStorage.setItem(
        'runingboy_unlocked_wardrobe_items',
        JSON.stringify(this.unlockedWardrobeItems)
      );
    } catch {
      // Ignore
    }
  }

  public setMapTheme(theme: MapThemeId) {
    this.theme = theme;
    const config = MAP_CONFIGS[theme];

    this.scene.background = new THREE.Color(config.skyColor);
    this.scene.fog = new THREE.Fog(config.fogColor, config.fogNear, config.fogFar);
    this.hemiLight.color.set(config.sunColor);
    this.hemiLight.groundColor.set(config.ambientColor);
    this.dirLight.color.set(config.sunColor);

    this.world.setTheme(theme);
  }

  public selectOrBuyCharacter(id: CharacterId): { ok: boolean; message: string } {
    if (this.unlockedCharacters.includes(id)) {
      this.selectedCharacter = id;
      this.boy.setCharacter(id, this.getSelectedWardrobe(id));
      this.saveStats();
      this.notifyStats();
      sound.playLaneSwitch();
      return { ok: true, message: 'Equipped!' };
    }

    const cfg = getCharacterConfig(id);
    if (this.totalCoins >= cfg.price) {
      this.totalCoins -= cfg.price;
      this.unlockedCharacters = [...this.unlockedCharacters, id];
      this.ensureDefaultWardrobeUnlocked(id);
      this.selectedCharacter = id;
      this.boy.setCharacter(id, this.getSelectedWardrobe(id));
      this.saveStats();
      this.notifyStats();
      sound.playPowerup();
      return { ok: true, message: `Unlocked ${cfg.name}!` };
    }

    return { ok: false, message: `Need ${cfg.price} coins!` };
  }

  public selectOrBuyWardrobeItem(
    id: CharacterId,
    slot: WardrobeSlot,
    itemId: string
  ): { ok: boolean; message: string } {
    if (!this.unlockedCharacters.includes(id)) {
      return { ok: false, message: 'Unlock hero first!' };
    }

    const meta = getWardrobeItemMeta(slot, itemId);
    const key = getWardrobeKey(id, slot, itemId);
    const isStarter = meta.price === 0;
    const isUnlocked = isStarter || this.unlockedWardrobeItems.includes(key);

    if (isUnlocked) {
      const current = this.getSelectedWardrobe(id);
      const next: CharacterWardrobe = { ...current, [slot]: itemId };
      this.selectedWardrobes = { ...this.selectedWardrobes, [id]: next };
      this.selectedCharacter = id;
      this.boy.setCharacter(id, next);
      this.saveStats();
      this.notifyStats();
      sound.playLaneSwitch();
      return { ok: true, message: `Equipped ${meta.label}!` };
    }

    if (this.totalCoins >= meta.price) {
      this.totalCoins -= meta.price;
      this.unlockedWardrobeItems = [...this.unlockedWardrobeItems, key];
      const current = this.getSelectedWardrobe(id);
      const next: CharacterWardrobe = { ...current, [slot]: itemId };
      this.selectedWardrobes = { ...this.selectedWardrobes, [id]: next };
      this.selectedCharacter = id;
      this.boy.setCharacter(id, next);
      this.saveStats();
      this.notifyStats();
      sound.playPowerup();
      return { ok: true, message: `Bought & wearing ${meta.label}!` };
    }

    return { ok: false, message: `Need ${meta.price} coins!` };
  }

  public grantAdReward(amount: number = 150) {
    this.totalCoins += amount;
    this.saveStats();
    this.notifyStats();
    sound.playPowerup();
  }

  public startGame() {
    this.resetPlayerState();
    this.state = 'PLAYING';
    this.callbacks.onStateChange(this.state);
    sound.startMusic();
    void admob.hideBanner();
  }

  public pauseGame() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this.callbacks.onStateChange(this.state);
      sound.stopMusic();
      void admob.showBanner();
    }
  }

  public resumeGame() {
    if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this.callbacks.onStateChange(this.state);
      sound.startMusic();
      void admob.hideBanner();
    }
  }

  public restartGame() {
    this.resetPlayerState();
    this.state = 'PLAYING';
    this.callbacks.onStateChange(this.state);
    sound.startMusic();
    void admob.hideBanner();
  }

  public toTitleScreen() {
    this.state = 'TITLE';
    this.callbacks.onStateChange(this.state);
    sound.stopMusic();
    this.resetPlayerState();
    void admob.showBanner();
  }

  private resetPlayerState() {
    this.lane = 0;
    this.currentX = 0;
    this.targetX = 0;
    this.y = 0;
    this.vy = 0;
    this.z = 0;
    this.runElapsed = 0;
    this.tierMultiplier = 1.0;
    this.speed = this.baseSpeed;
    this.action = 'RUN';
    this.isGrounded = true;
    this.groundY = 0;
    this.slideTimer = 0;

    this.hoverboardTimer = 0;
    this.magnetTimer = 0;
    this.sneakersTimer = 0;
    this.jetpackTimer = 0;
    this.multiplierTimer = 0;
    this.overdriveTimer = 0;
    this.energy = 0;

    this.score = 0;
    this.coins = 0;
    this.distance = 0;
    this.scoreMultiplier = 1;

    this.boy.group.position.set(0, 0, 0);
    this.boy.group.rotation.set(0, 0, 0);

    this.world.clearAll();
    this.pushActivePowerups();
    this.notifyStats();
  }

  // Movement Controls
  public moveLeft() {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return;
    if (this.lane > -1) {
      this.lane--;
      this.targetX = LANE_COORDS[this.lane + 1];
      sound.playLaneSwitch();
    }
  }

  public moveRight() {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return;
    if (this.lane < 1) {
      this.lane++;
      this.targetX = LANE_COORDS[this.lane + 1];
      sound.playLaneSwitch();
    }
  }

  public jump() {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return;
    if (this.jetpackTimer > 0) return;

    if (this.isGrounded) {
      const isSneakers = this.sneakersTimer > 0;
      this.vy = isSneakers ? 18.5 : 14.5;
      this.isGrounded = false;
      this.action = 'JUMP';
      this.slideTimer = 0;
      sound.playJump(isSneakers);
    }
  }

  public slide() {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return;
    if (this.jetpackTimer > 0) return;

    this.slideTimer = this.slideDuration;
    this.action = 'SLIDE';
    sound.playSlide();

    if (!this.isGrounded) {
      this.vy = -24;
    }
  }

  // Energy & Consumable Activations
  public activateHoverboard(): boolean {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return false;
    if (this.hoverboardTimer > 0 || this.hoverboardStock <= 0) return false;

    this.hoverboardStock--;
    this.hoverboardTimer = 30;
    sound.playHoverboardStart();
    this.saveStats();
    this.notifyStats();
    return true;
  }

  public activateEnergyDrink(): boolean {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return false;
    if (this.overdriveTimer > 0 || this.energyDrinkStock <= 0) return false;

    this.energyDrinkStock--;
    this.triggerOverdrive(10);
    this.saveStats();
    this.notifyStats();
    return true;
  }

  public activateMegaBattery(): boolean {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return false;
    if (this.batteryStock <= 0) return false;

    this.batteryStock--;
    this.magnetTimer = Math.max(this.magnetTimer, 15);
    this.multiplierTimer = Math.max(this.multiplierTimer, 15);
    sound.playPowerup();
    this.particles.spawnEnergyBurst(this.currentX, this.y, this.z);
    this.saveStats();
    this.notifyStats();
    return true;
  }

  public activateJetpackFuel(): boolean {
    if (this.state !== 'PLAYING' || this.action === 'CRASH') return false;
    if (this.jetpackTimer > 0 || this.jetpackStock <= 0) return false;

    this.jetpackStock--;
    this.jetpackTimer = 14;
    sound.playPowerup();
    sound.startJetpackLoop();
    this.saveStats();
    this.notifyStats();
    return true;
  }

  private triggerOverdrive(duration = 10) {
    this.overdriveTimer = duration;
    this.energy = 100;
    sound.playPowerup();
    this.particles.spawnEnergyBurst(this.currentX, this.y, this.z);
  }

  // Shop Purchases
  public buyHoverboard(): boolean {
    if (this.totalCoins >= 200) {
      this.totalCoins -= 200;
      this.hoverboardStock++;
      this.saveStats();
      this.notifyStats();
      sound.playPowerup();
      return true;
    }
    return false;
  }

  public buyEnergyItem(itemId: 'hoverboard' | 'energy_drink' | 'mega_battery' | 'jetpack_fuel'): boolean {
    const prices = {
      hoverboard: 200,
      energy_drink: 150,
      mega_battery: 220,
      jetpack_fuel: 300,
    };
    const cost = prices[itemId];
    if (this.totalCoins < cost) return false;

    this.totalCoins -= cost;
    if (itemId === 'hoverboard') this.hoverboardStock++;
    if (itemId === 'energy_drink') this.energyDrinkStock++;
    if (itemId === 'mega_battery') this.batteryStock++;
    if (itemId === 'jetpack_fuel') this.jetpackStock++;

    this.saveStats();
    this.notifyStats();
    sound.playPowerup();
    return true;
  }

  private notifyStats() {
    this.callbacks.onStatsUpdate({
      score: Math.floor(this.score),
      coins: this.coins,
      highestCoins: this.highestCoins,
      distance: Math.floor(this.distance),
      speed: Math.floor(this.speed),
      highScore: this.highScore,
      totalCoins: this.totalCoins,
      energy: Math.round(this.energy),
      isOverdrive: this.overdriveTimer > 0,
      hoverboardStock: this.hoverboardStock,
      energyDrinkStock: this.energyDrinkStock,
      batteryStock: this.batteryStock,
      jetpackStock: this.jetpackStock,
      selectedCharacter: this.selectedCharacter,
      unlockedCharacters: this.unlockedCharacters,
      selectedWardrobes: { ...this.selectedWardrobes },
      unlockedWardrobeItems: [...this.unlockedWardrobeItems],
    });
  }

  private tick(now: number) {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    this.update(dt);
    this.render();

    this.frameId = requestAnimationFrame(this.tick);
  }

  private update(dt: number) {
    // Title Screen live 3D front-3/4 showcase camera framing the animated hero
    if (this.state === 'TITLE') {
      const sway = Math.sin(performance.now() * 0.00075) * 0.78;
      const dist = 3.4;
      this.camera.position.set(Math.sin(sway) * dist, 1.62, -6 - Math.cos(sway) * dist);
      this.camera.lookAt(0, 0.98, -6);
      this.boy.group.position.set(0, 0, -6);
      this.boy.update(dt, 9.0, 'RUN', 0, false, false, false, false, 0);
      this.particles.update(dt);
      return;
    }

    if (this.state === 'PAUSED') return;

    if (this.state === 'GAME_OVER') {
      this.boy.update(dt, 0, 'CRASH', 0, false, false, false, false, this.groundY);
      this.particles.update(dt);
      return;
    }

    // PLAYING State
    this.runElapsed += dt;

    // 1. Calm Intro Ramp + +10% Speed Boost per 100m Milestone (100m=+10%, 200m=+20%, ...)
    const introFactor = Math.min(1, this.runElapsed / 1.5);
    const currentBase = 8.0 + (this.baseSpeed - 8.0) * introFactor;
    const speedTier = Math.floor(this.distance / 100);
    const targetTierMultiplier = Math.min(2.4, 1 + speedTier * 0.1);
    this.tierMultiplier += (targetTierMultiplier - this.tierMultiplier) * Math.min(dt * 1.5, 1);
    const overdriveBoost = this.overdriveTimer > 0 ? 6.5 : 0;
    this.speed = currentBase * this.tierMultiplier + overdriveBoost;

    this.distance += this.speed * dt;

    // 2. Score Accumulation
    const activeMult =
      this.scoreMultiplier *
      (this.multiplierTimer > 0 ? 2 : 1) *
      (this.overdriveTimer > 0 ? 2 : 1);
    this.score += this.speed * dt * activeMult;
    if (this.score > this.highScore) {
      this.highScore = Math.floor(this.score);
      this.saveStats();
    }

    // 3. Move along track Z
    this.z -= this.speed * dt;

    // 4. Smooth lane switching lerp
    this.currentX += (this.targetX - this.currentX) * Math.min(dt * 14, 1);
    const laneOffsetRatio = (this.targetX - this.currentX) / LANE_WIDTH;

    // 5. Update Powerup & Energy Timers
    if (this.hoverboardTimer > 0) this.hoverboardTimer -= dt;
    if (this.magnetTimer > 0) this.magnetTimer -= dt;
    if (this.sneakersTimer > 0) this.sneakersTimer -= dt;
    if (this.multiplierTimer > 0) this.multiplierTimer -= dt;

    if (this.overdriveTimer > 0) {
      this.overdriveTimer -= dt;
      this.energy = Math.max(0, (this.overdriveTimer / 10) * 100);
      this.particles.spawnOverdriveTrail(this.currentX, this.y, this.z);
    }

    if (this.jetpackTimer > 0) {
      this.jetpackTimer -= dt;
      this.groundY = 7.5;
      this.action = 'FLY';
      this.particles.spawnJetpackFlames(this.currentX, this.y, this.z);
      if (this.jetpackTimer <= 0) {
        sound.stopJetpackLoop();
        this.groundY = 0;
      }
    } else {
      this.checkTrainRoofSupport();
    }

    // 6. Vertical Kinematics (Jump & Gravity)
    if (this.jetpackTimer > 0) {
      this.y += (this.groundY - this.y) * Math.min(dt * 6, 1);
      this.isGrounded = false;
    } else {
      if (!this.isGrounded) {
        this.vy += this.gravity * dt;
        this.y += this.vy * dt;
        if (this.y <= this.groundY) {
          this.y = this.groundY;
          this.vy = 0;
          this.isGrounded = true;
          if (this.action === 'JUMP') {
            this.action = 'RUN';
          }
        }
      } else {
        if (this.y > this.groundY) {
          this.isGrounded = false;
        } else {
          this.y = this.groundY;
        }
      }
    }

    // 7. Slide countdown
    if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      this.action = 'SLIDE';
      this.particles.spawnSlideSparks(this.currentX, this.y, this.z);
      if (this.slideTimer <= 0) {
        this.action = this.isGrounded ? 'RUN' : 'JUMP';
      }
    }

    // 8. Update Boy 3D Mesh
    this.boy.group.position.set(this.currentX, this.y, this.z);
    this.boy.update(
      dt,
      this.speed,
      this.action,
      laneOffsetRatio,
      this.sneakersTimer > 0,
      this.hoverboardTimer > 0,
      this.jetpackTimer > 0,
      this.overdriveTimer > 0,
      this.groundY
    );

    if (this.hoverboardTimer > 0) {
      this.particles.spawnHoverboardSparks(this.currentX, this.y, this.z);
    }

    // 9. Update World & Particles
    const skyRemainingDist = this.jetpackTimer > 0 ? this.jetpackTimer * this.speed : 0;
    this.world.update(
      this.z,
      dt,
      this.currentX,
      this.y,
      this.magnetTimer > 0 || this.overdriveTimer > 0,
      skyRemainingDist
    );
    this.particles.update(dt);

    // 10. Check Collisions
    this.checkCollisions();

    // 11. Camera Tracking & Dynamic FOV
    this.updateCamera(dt, laneOffsetRatio);

    // 12. Sync HUD
    this.pushActivePowerups();
    this.notifyStats();
  }

  private checkTrainRoofSupport() {
    let supportedHeight = 0;
    const currentZ = this.z;

    for (const obs of this.world.obstacles) {
      if (obs.type === 'TRAIN_STATIC' || obs.type === 'TRAIN_MOVING' || obs.type === 'TRAIN_RAMP') {
        const obsX = LANE_COORDS[obs.lane + 1];
        if (Math.abs(this.currentX - obsX) < 1.0) {
          const frontZ = obs.z + obs.length / 2;
          const backZ = obs.z - obs.length / 2;

          if (obs.hasRamp) {
            const rampFrontZ = frontZ + 5.2;
            if (currentZ <= rampFrontZ && currentZ >= frontZ) {
              const rampProgress = (rampFrontZ - currentZ) / 5.2;
              supportedHeight = Math.max(supportedHeight, rampProgress * obs.height);
            }
          }

          if (currentZ <= frontZ && currentZ >= backZ) {
            if (this.y >= obs.height - 0.4) {
              supportedHeight = Math.max(supportedHeight, obs.height);
            }
          }
        }
      }
    }
    this.groundY = supportedHeight;
  }

  private checkCollisions() {
    const px = this.currentX;
    const py = this.y;
    const pz = this.z;
    const isSliding = this.action === 'SLIDE';

    // 1. Coin Collisions
    for (const coin of this.world.coins) {
      if (!coin.collected) {
        const dx = px - coin.x;
        const dy = py + 0.8 - coin.y;
        const dz = pz - coin.z;
        if (Math.abs(dx) < 1.15 && Math.abs(dy) < 1.35 && Math.abs(dz) < 1.45) {
          coin.collected = true;
          this.coins++;
          if (this.coins > this.highestCoins) {
            this.highestCoins = this.coins;
            this.saveStats();
          }
          this.totalCoins++;
          this.score += 60 * (this.multiplierTimer > 0 ? 2 : 1);

          // Charge Energy Meter
          if (this.overdriveTimer <= 0) {
            this.energy = Math.min(100, this.energy + 3.5);
            if (this.energy >= 100) {
              this.triggerOverdrive(10);
            }
          }

          sound.playCoin();
          this.particles.spawnCoinBurst(coin.x, coin.y, coin.z);
        }
      }
    }

    // 2. Powerup & Energy Bolt Collisions
    for (const pw of this.world.powerups) {
      if (!pw.collected) {
        const dx = px - pw.x;
        const dy = py + 0.9 - pw.y;
        const dz = pz - pw.z;
        if (Math.abs(dx) < 1.25 && Math.abs(dy) < 1.5 && Math.abs(dz) < 1.55) {
          pw.collected = true;
          this.applyPowerup(pw.type);
          sound.playPowerup();
          this.particles.spawnEnergyBurst(pw.x, pw.y, pw.z);
        }
      }
    }

    if (this.jetpackTimer > 0) return;

    // 3. Obstacle Collisions
    for (const obs of this.world.obstacles) {
      const obsX = LANE_COORDS[obs.lane + 1];
      const dx = Math.abs(px - obsX);

      if (dx < 0.9) {
        const frontZ = obs.z + obs.length / 2;
        const backZ = obs.z - obs.length / 2;

        if (pz <= frontZ + 0.3 && pz >= backZ - 0.3) {
          if (obs.type === 'HURDLE_LOW') {
            if (py < 0.8) {
              this.handleCrash(obs);
              return;
            }
          } else if (obs.type === 'BARRIER_HIGH') {
            if (!isSliding && py < 1.9) {
              this.handleCrash(obs);
              return;
            }
          } else if (obs.type === 'TRAIN_STATIC' || obs.type === 'TRAIN_MOVING' || obs.type === 'TRAIN_RAMP') {
            if (obs.hasRamp && pz > frontZ - 1.5) continue;
            if (py >= obs.height - 0.35) continue;
            this.handleCrash(obs);
            return;
          }
        }
      }
    }
  }

  private handleCrash(obs: { z: number; mesh: THREE.Group }) {
    // Overdrive smashes straight through obstacles!
    if (this.overdriveTimer > 0) {
      sound.playHoverboardBreak();
      this.particles.spawnEnergyBurst(this.currentX, this.y, this.z);
      this.cameraShakeIntensity = 0.45;
      obs.z = this.z + 60;
      this.score += 250;
      return;
    }

    // Hoverboard shield protection!
    if (this.hoverboardTimer > 0) {
      this.hoverboardTimer = 0;
      sound.playHoverboardBreak();
      this.particles.spawnCrashExplosion(this.currentX, this.y, this.z);
      this.cameraShakeIntensity = 0.6;
      obs.z = this.z + 50;
      return;
    }

    // Fatal Crash
    this.action = 'CRASH';
    this.state = 'GAME_OVER';
    sound.playCrash();
    sound.stopMusic();
    sound.stopJetpackLoop();
    this.particles.spawnCrashExplosion(this.currentX, this.y, this.z);
    this.cameraShakeIntensity = 0.9;
    this.saveStats();

    setTimeout(() => {
      sound.playGameOver();
      this.callbacks.onStateChange(this.state);
      void admob.showBanner();
      void admob.maybeShowInterstitialOnGameOver();
    }, 850);
  }

  private applyPowerup(type: PowerupType) {
    if (type === 'HOVERBOARD') {
      this.hoverboardTimer = 30;
      sound.playHoverboardStart();
    } else if (type === 'MAGNET') {
      this.magnetTimer = 15;
    } else if (type === 'SNEAKERS') {
      this.sneakersTimer = 18;
    } else if (type === 'JETPACK') {
      this.jetpackTimer = 14;
      sound.startJetpackLoop();
    } else if (type === 'MULTIPLIER') {
      this.multiplierTimer = 20;
    } else if (type === 'ENERGY_BOLT') {
      if (this.overdriveTimer > 0) {
        this.overdriveTimer = Math.min(12, this.overdriveTimer + 3);
      } else {
        this.energy = Math.min(100, this.energy + 35);
        if (this.energy >= 100) {
          this.triggerOverdrive(10);
        }
      }
    }
  }

  private pushActivePowerups() {
    const list: { type: PowerupType; remaining: number; max: number }[] = [];
    if (this.overdriveTimer > 0) list.push({ type: 'OVERDRIVE', remaining: this.overdriveTimer, max: 10 });
    if (this.hoverboardTimer > 0) list.push({ type: 'HOVERBOARD', remaining: this.hoverboardTimer, max: 30 });
    if (this.magnetTimer > 0) list.push({ type: 'MAGNET', remaining: this.magnetTimer, max: 15 });
    if (this.sneakersTimer > 0) list.push({ type: 'SNEAKERS', remaining: this.sneakersTimer, max: 18 });
    if (this.jetpackTimer > 0) list.push({ type: 'JETPACK', remaining: this.jetpackTimer, max: 14 });
    if (this.multiplierTimer > 0) list.push({ type: 'MULTIPLIER', remaining: this.multiplierTimer, max: 20 });
    this.callbacks.onPowerupUpdate(list);
  }

  private updateCamera(dt: number, laneOffsetRatio: number) {
    const targetCamX = this.currentX * 0.45;
    const targetCamY = Math.max(this.y + 3.1, 3.1);
    const targetCamZ = this.z + (this.jetpackTimer > 0 ? 8.5 : 6.6);

    this.camera.position.x += (targetCamX - this.camera.position.x) * Math.min(dt * 12, 1);
    this.camera.position.y += (targetCamY - this.camera.position.y) * Math.min(dt * 10, 1);
    this.camera.position.z += (targetCamZ - this.camera.position.z) * Math.min(dt * 18, 1);

    // Dynamic FOV boost during Overdrive / Jetpack
    const targetFov = this.overdriveTimer > 0 || this.jetpackTimer > 0 ? 74 : 64;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(dt * 6, 1);
      this.camera.updateProjectionMatrix();
    }

    if (this.cameraShakeIntensity > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.cameraShakeIntensity;
      this.cameraShakeIntensity *= Math.pow(0.05, dt);
    } else {
      this.cameraShakeIntensity = 0;
    }

    const lookTargetY = this.y * 0.5 + 1.35;
    this.camera.lookAt(this.currentX * 0.2, lookTargetY, this.z - 10);
    this.camera.rotation.z += -laneOffsetRatio * 0.03;

    this.dirLight.position.set(14, 26, this.z + 10);
    this.dirLight.target.position.set(0, 0, this.z - 10);
    this.dirLight.target.updateMatrixWorld();
  }

  private render() {
    this.renderer.render(this.scene, this.camera);
  }

  private onResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public destroy() {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.onResize);
    sound.stopMusic();
    sound.stopJetpackLoop();
    this.renderer.dispose();
  }
}
