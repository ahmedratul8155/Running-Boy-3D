import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GameEngine } from './game/engine';
import {
  CharacterId,
  GameState,
  MapThemeId,
  PlayerStats,
  PowerupType,
  WardrobeSlot,
} from './game/types';
import { DEFAULT_WARDROBE, getCharacterConfig, getWardrobeItemMeta } from './game/charactersData';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { PauseModal } from './components/PauseModal';
import { ShopModal } from './components/ShopModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AdMobTestOverlay } from './components/AdMobTestOverlay';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { admob, WebTestAdRequest } from './game/admob';

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE');
  const [currentTheme, setCurrentTheme] = useState<MapThemeId>('NEON_CITY');
  const [isShopOpen, setIsShopOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [webTestAd, setWebTestAd] = useState<WebTestAdRequest | null>(null);

  const [stats, setStats] = useState<PlayerStats>({
    score: 0,
    coins: 0,
    highestCoins: 0,
    distance: 0,
    speed: 11,
    highScore: 0,
    totalCoins: 500,
    energy: 0,
    isOverdrive: false,
    hoverboardStock: 3,
    energyDrinkStock: 2,
    batteryStock: 1,
    jetpackStock: 1,
    selectedCharacter: 'kairo',
    unlockedCharacters: ['kairo'],
    selectedWardrobes: { kairo: { ...DEFAULT_WARDROBE } },
    unlockedWardrobeItems: [
      'kairo:top:hoodie',
      'kairo:pant:jeans',
      'kairo:shoe:sneakers',
    ],
  });

  const [activePowerups, setActivePowerups] = useState<
    { type: PowerupType; remaining: number; max: number }[]
  >([]);

  // Initialize Game Engine once
  useEffect(() => {
    if (!containerRef.current) return;

    const engine = new GameEngine(containerRef.current, {
      onStatsUpdate: (newStats) => {
        setStats(newStats);
      },
      onStateChange: (newState) => {
        setGameState(newState);
      },
      onPowerupUpdate: (powerups) => {
        setActivePowerups(powerups);
      },
    });

    engineRef.current = engine;

    admob.registerWebAdOverlay((req) => setWebTestAd(req));
    void admob.initialize().then(() => admob.showBanner());

    return () => {
      admob.registerWebAdOverlay(() => {});
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Escape') {
        if (isPrivacyOpen) {
          setIsPrivacyOpen(false);
          return;
        }
        if (isShopOpen) {
          setIsShopOpen(false);
          return;
        }
        if (engine.state === 'PLAYING') {
          engine.pauseGame();
        } else if (engine.state === 'PAUSED') {
          engine.resumeGame();
        }
        return;
      }

      if (e.code === 'KeyP') {
        if (engine.state === 'PLAYING') engine.pauseGame();
        return;
      }

      if (isShopOpen || isPrivacyOpen) return;

      if (engine.state === 'TITLE') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          engine.startGame();
        }
        return;
      }

      if (engine.state === 'GAME_OVER') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          engine.restartGame();
        }
        return;
      }

      if (engine.state === 'PLAYING') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          engine.moveLeft();
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          engine.moveRight();
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          engine.jump();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          engine.slide();
        } else if (e.code === 'Space') {
          e.preventDefault();
          engine.activateHoverboard();
        } else if (e.code === 'KeyE') {
          e.preventDefault();
          engine.activateEnergyDrink();
        } else if (e.code === 'KeyB') {
          e.preventDefault();
          engine.activateMegaBattery();
        } else if (e.code === 'KeyF') {
          e.preventDefault();
          engine.activateJetpackFuel();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isShopOpen, isPrivacyOpen]);

  // Touch Swipe Controls for mobile
  useEffect(() => {
    let touchStartX = 0;
    let touchStartY = 0;
    let lastTapTime = 0;

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;

        const now = Date.now();
        if (now - lastTapTime < 300) {
          engineRef.current?.activateHoverboard();
        }
        lastTapTime = now;
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!engineRef.current || engineRef.current.state !== 'PLAYING') return;

      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const dx = touchEndX - touchStartX;
      const dy = touchEndY - touchStartY;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);

      const minSwipeDistance = 25;

      if (Math.max(absDx, absDy) > minSwipeDistance) {
        if (absDx > absDy) {
          if (dx > 0) engineRef.current.moveRight();
          else engineRef.current.moveLeft();
        } else {
          if (dy < 0) engineRef.current.jump();
          else engineRef.current.slide();
        }
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
    };
  }, []);

  const handleSelectTheme = useCallback((theme: MapThemeId) => {
    setCurrentTheme(theme);
    engineRef.current?.setMapTheme(theme);
  }, []);

  const handleStart = useCallback(() => {
    engineRef.current?.startGame();
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.pauseGame();
  }, []);

  const handleResume = useCallback(() => {
    engineRef.current?.resumeGame();
  }, []);

  const handleRestart = useCallback(() => {
    engineRef.current?.restartGame();
  }, []);

  const handleHome = useCallback(() => {
    engineRef.current?.toTitleScreen();
  }, []);

  const handleActivateHoverboard = useCallback(() => {
    engineRef.current?.activateHoverboard();
  }, []);

  const handleActivateEnergyDrink = useCallback(() => {
    engineRef.current?.activateEnergyDrink();
  }, []);

  const handleActivateBattery = useCallback(() => {
    engineRef.current?.activateMegaBattery();
  }, []);

  const handleActivateJetpack = useCallback(() => {
    engineRef.current?.activateJetpackFuel();
  }, []);

  const handleSelectOrBuyCharacter = useCallback((id: CharacterId) => {
    if (engineRef.current) {
      return engineRef.current.selectOrBuyCharacter(id);
    }
    return { ok: false, message: 'Engine not ready' };
  }, []);

  const handleSelectOrBuyWardrobeItem = useCallback(
    (id: CharacterId, slot: WardrobeSlot, itemId: string) => {
      if (engineRef.current) {
        return engineRef.current.selectOrBuyWardrobeItem(id, slot, itemId);
      }
      return { ok: false, message: 'Engine not ready' };
    },
    []
  );

  const handleBuyEnergyItem = useCallback(
    (itemId: 'hoverboard' | 'energy_drink' | 'mega_battery' | 'jetpack_fuel') => {
      if (engineRef.current) {
        return engineRef.current.buyEnergyItem(itemId);
      }
      return false;
    },
    []
  );

  const handleWatchRewardAd = useCallback(async () => {
    const rewarded = await admob.showRewardedAd();
    if (rewarded && engineRef.current) {
      engineRef.current.grantAdReward(150);
    }
    return rewarded;
  }, []);

  const selectedChar = getCharacterConfig(stats.selectedCharacter);
  const selectedWardrobe = stats.selectedWardrobes[stats.selectedCharacter] || DEFAULT_WARDROBE;
  const topLabel = getWardrobeItemMeta('top', selectedWardrobe.top).label;
  const shoeLabel = getWardrobeItemMeta('shoe', selectedWardrobe.shoe).label;
  const selectedCharName = `${selectedChar.name} · ${topLabel} & ${shoeLabel}`;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-black font-sans select-none">
      {/* 3D WebGL Canvas Viewport */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Title Screen Overlay */}
      {gameState === 'TITLE' && !isShopOpen && !isPrivacyOpen && (
        <TitleScreen
          currentTheme={currentTheme}
          onSelectTheme={handleSelectTheme}
          onStart={handleStart}
          onOpenShop={() => setIsShopOpen(true)}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          highScore={stats.highScore}
          totalCoins={stats.totalCoins}
          highestCoins={stats.highestCoins}
          hoverboardStock={stats.hoverboardStock}
          selectedCharacterName={selectedCharName}
          unlockedCount={stats.unlockedCharacters.length}
        />
      )}

      {/* In-Game Active HUD */}
      {gameState === 'PLAYING' && (
        <GameHUD
          stats={stats}
          activePowerups={activePowerups}
          onPause={handlePause}
          onActivateHoverboard={handleActivateHoverboard}
          onActivateEnergyDrink={handleActivateEnergyDrink}
          onActivateBattery={handleActivateBattery}
          onActivateJetpack={handleActivateJetpack}
          onMoveLeft={() => engineRef.current?.moveLeft()}
          onMoveRight={() => engineRef.current?.moveRight()}
          onJump={() => engineRef.current?.jump()}
          onSlide={() => engineRef.current?.slide()}
        />
      )}

      {/* Pause Menu Modal */}
      {gameState === 'PAUSED' && (
        <PauseModal
          currentTheme={currentTheme}
          onResume={handleResume}
          onRestart={handleRestart}
          onHome={handleHome}
          onSelectTheme={handleSelectTheme}
        />
      )}

      {/* Game Over Modal */}
      {gameState === 'GAME_OVER' && !isShopOpen && (
        <GameOverModal
          stats={stats}
          currentTheme={currentTheme}
          onRestart={handleRestart}
          onHome={handleHome}
          onOpenShop={() => setIsShopOpen(true)}
          onSelectTheme={handleSelectTheme}
          onWatchRewardAd={handleWatchRewardAd}
        />
      )}

      {/* Gear & Heroes Shop Modal */}
      {isShopOpen && (
        <ShopModal
          stats={stats}
          onClose={() => setIsShopOpen(false)}
          onSelectOrBuyCharacter={handleSelectOrBuyCharacter}
          onSelectOrBuyWardrobeItem={handleSelectOrBuyWardrobeItem}
          onBuyEnergyItem={handleBuyEnergyItem}
          onWatchRewardAd={handleWatchRewardAd}
        />
      )}

      {/* Google AdMob Test Ad Overlay (Web Preview) */}
      <AdMobTestOverlay request={webTestAd} />

      {/* In-App Privacy Policy Modal */}
      {isPrivacyOpen && <PrivacyPolicyModal onClose={() => setIsPrivacyOpen(false)} />}

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
