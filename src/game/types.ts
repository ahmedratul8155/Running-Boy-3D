export type GameState = 'TITLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export type MapThemeId = 'NEON_CITY' | 'SUNSET_DESERT' | 'SAKURA_GARDEN';

export type CharacterId =
  | 'kairo'
  | 'zayden'
  | 'rizz'
  | 'nova'
  | 'axel'
  | 'jett'
  | 'milo'
  | 'ace'
  | 'sora'
  | 'dante';

export type TopStyle = 'hoodie' | 'tshirt' | 'shirt' | 'jersey' | 'suit';
export type PantStyle = 'jeans' | 'cargo' | 'joggers' | 'shorts';
export type ShoeStyle = 'sneakers' | 'boots' | 'shoes' | 'slippers' | 'chappal';

export type WardrobeSlot = 'top' | 'pant' | 'shoe';

export interface CharacterWardrobe {
  top: TopStyle;
  pant: PantStyle;
  shoe: ShoeStyle;
}

export type CharacterAccessory =
  | 'none'
  | 'cap'
  | 'headphones'
  | 'flame_hair'
  | 'headband';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  title: string;
  price: number;
  skinColor: number;
  hairColor: number;
  glowColor: number;
  irisColor?: number;
  accessory: CharacterAccessory;
  hasMustache?: boolean;
  hasSunglasses?: boolean;
  hasGlasses?: boolean;
  hasBackpack?: boolean;
  bodyScaleX?: number;
  bodyScaleZ?: number;
  jerseyNumber: string;
  palette: {
    hoodie: number;
    hoodieVest: number;
    tshirt: number;
    shirt: number;
    jersey: number;
    jerseyStripe: number;
    suit: number;
    suitTie: number;
    jeans: number;
    cargo: number;
    joggers: number;
    shorts: number;
    sneakers: number;
    boots: number;
    shoes: number;
    slippers: number;
    chappal: number;
    accent: number;
  };
}

export interface WardrobeItemMeta<T extends string = string> {
  id: T;
  label: string;
  sublabel: string;
  price: number;
}

export interface MapThemeConfig {
  id: MapThemeId;
  name: string;
  tagline: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  ambientColor: string;
  groundColor: string;
  roadColor: string;
  laneDividerColor: string;
  railColor: string;
  railTieColor: string;
  trainColors: [string, string, string];
  trainAccentColor: string;
  hurdleColor: string;
  sceneryType: 'cyber' | 'desert' | 'sakura';
  barrierBannerText: string;
}

export type PlayerAction = 'RUN' | 'JUMP' | 'SLIDE' | 'CRASH' | 'FLY';

export interface PlayerStats {
  score: number;
  coins: number;
  highestCoins: number;
  distance: number;
  speed: number;
  highScore: number;
  totalCoins: number;
  energy: number;
  isOverdrive: boolean;
  hoverboardStock: number;
  energyDrinkStock: number;
  batteryStock: number;
  jetpackStock: number;
  selectedCharacter: CharacterId;
  unlockedCharacters: CharacterId[];
  selectedWardrobes: Record<string, CharacterWardrobe>;
  unlockedWardrobeItems: string[];
}

export type ObstacleType =
  | 'HURDLE_LOW'
  | 'BARRIER_HIGH'
  | 'TRAIN_STATIC'
  | 'TRAIN_MOVING'
  | 'TRAIN_RAMP';

export type PowerupType =
  | 'HOVERBOARD'
  | 'MAGNET'
  | 'SNEAKERS'
  | 'JETPACK'
  | 'MULTIPLIER'
  | 'ENERGY_BOLT'
  | 'OVERDRIVE';

export interface ActivePowerupInfo {
  type: PowerupType;
  duration: number;
  maxDuration: number;
  color: string;
  icon: string;
  label: string;
}
