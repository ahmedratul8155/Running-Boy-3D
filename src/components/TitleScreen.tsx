import React from 'react';
import { MapThemeId } from '../game/types';
import { MAP_CONFIGS } from '../game/materials';
import { Sparkles, Play, Volume2, VolumeX, ShoppingBag } from 'lucide-react';
import { sound } from '../game/audio';
import { CHARACTERS } from '../game/charactersData';
import { PWAInstallButton } from './PWAInstallButton';
import emblemLogo from '../assets/images/running_boy_emblem_1796999294731.jpg';
import wordmarkLogo from '../assets/images/running_boy_wordmark_1796999295706.jpg';

interface TitleScreenProps {
  currentTheme: MapThemeId;
  onSelectTheme: (theme: MapThemeId) => void;
  onStart: () => void;
  onOpenShop: () => void;
  onOpenPrivacy: () => void;
  highScore: number;
  totalCoins: number;
  highestCoins: number;
  hoverboardStock: number;
  selectedCharacterName: string;
  unlockedCount: number;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  currentTheme,
  onSelectTheme,
  onStart,
  onOpenShop,
  onOpenPrivacy,
  highScore,
  totalCoins,
  highestCoins,
  hoverboardStock,
  selectedCharacterName,
  unlockedCount,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const themes: MapThemeId[] = ['NEON_CITY', 'SUNSET_DESERT', 'SAKURA_GARDEN'];

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-5 md:p-8 pointer-events-none select-none">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between w-full pointer-events-auto">
        <div className="flex items-center gap-3 bg-slate-950/85 border-b-4 border-slate-800 border border-white/15 px-4 py-2 rounded-2xl shadow-2xl">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-extrabold text-lg">🪙</span>
            <span className="text-white font-black tracking-wider text-lg tabular-nums">
              {totalCoins.toLocaleString()}
            </span>
          </div>
          <div className="h-4 w-px bg-white/20" />
          <div className="flex items-center gap-1.5 text-xs font-bold text-gray-300">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>BEST:</span>
            <span className="text-cyan-300 tabular-nums">{highScore.toLocaleString()}</span>
          </div>
          <div className="h-4 w-px bg-white/20 hidden sm:block" />
          <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-gray-300">
            <span>HIGH COIN:</span>
            <span className="text-yellow-300 tabular-nums">{highestCoins.toLocaleString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <PWAInstallButton />

          <button
            onClick={onOpenShop}
            className="flex items-center gap-2.5 bg-gradient-to-b from-cyan-500 to-blue-700 hover:from-cyan-400 hover:to-blue-600 text-white font-black px-4 py-2.5 rounded-2xl shadow-xl border-b-4 border-blue-900 border-t border-cyan-300/60 transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-yellow-300" />
            <span className="text-sm tracking-wide">HEROES & SHOP</span>
            <span className="bg-black/40 px-2 py-0.5 rounded-lg text-xs text-yellow-300 tabular-nums">
              {unlockedCount}/{CHARACTERS.length}
            </span>
          </button>

          <button
            onClick={handleToggleMute}
            className="p-2.5 bg-slate-950/85 hover:bg-slate-900 border border-white/20 border-b-4 border-b-slate-800 rounded-2xl text-white shadow-xl transition-transform active:scale-95 cursor-pointer"
            title="Toggle Sound"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Hero Center Lockup & Logo */}
      <div className="flex flex-col items-center justify-center my-auto pointer-events-auto max-w-2xl mx-auto text-center">
        {/* Gen Z Running Boy Emblem + Chrome Wordmark Lockup */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-4 mb-3">
          <div className="relative shrink-0 rounded-2xl p-[2px] bg-gradient-to-br from-cyan-400 via-pink-500 to-lime-300 shadow-[0_0_28px_rgba(0,240,255,0.4)]">
            <img
              src={emblemLogo}
              alt="Running Boy Gen Z Emblem Logo"
              referrerPolicy="no-referrer"
              className="w-16 h-16 sm:w-22 sm:h-22 rounded-[14px] object-cover bg-[#090d16]"
            />
          </div>
          <div className="w-72 sm:w-96 h-24 sm:h-28 overflow-hidden flex items-center justify-center drop-shadow-[0_10px_24px_rgba(0,0,0,0.9)]">
            <img
              src={wordmarkLogo}
              alt="Running Boy Y2K Chrome Logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center mix-blend-screen scale-110"
            />
          </div>
        </div>

        {/* Active Runner Pill */}
        <div className="mb-4 inline-flex items-center gap-2 bg-slate-950/80 border border-cyan-400/30 px-4 py-1 rounded-full text-xs font-bold text-cyan-200 shadow-lg">
          <span>RUNNER:</span>
          <span className="text-white font-black">{selectedCharacterName}</span>
          <span className="text-white/30">•</span>
          <span>🛹 {hoverboardStock}</span>
        </div>

        {/* 3 Map Selector Cards with 3D Beveled Depth */}
        <div className="mb-6 w-full max-w-xl">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
            {themes.map((th) => {
              const cfg = MAP_CONFIGS[th];
              const isSelected = currentTheme === th;
              return (
                <button
                  key={th}
                  onClick={() => onSelectTheme(th)}
                  className={`flex flex-col items-center text-center p-3 sm:p-3.5 rounded-2xl transition-all cursor-pointer border-b-4 ${
                    isSelected
                      ? 'bg-gradient-to-b from-white/25 to-white/10 border-white border-b-cyan-300 text-white shadow-2xl scale-105 ring-2 ring-cyan-400/60'
                      : 'bg-slate-950/80 hover:bg-slate-900 border border-white/15 border-b-slate-800 text-gray-300 hover:border-white/40'
                  }`}
                >
                  <span className="text-2xl sm:text-3xl mb-1">
                    {th === 'NEON_CITY' ? '🗼' : th === 'SUNSET_DESERT' ? '🏛️' : '🏰'}
                  </span>
                  <span className="font-black text-xs sm:text-sm tracking-wide leading-tight">
                    {cfg.name}
                  </span>
                  <span className="text-[10px] text-gray-300/80 mt-0.5 hidden sm:block truncate w-full">
                    {th === 'NEON_CITY' ? 'Paris Boulevard' : th === 'SUNSET_DESERT' ? 'Lisbon Sunset' : 'Prague Spring'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Arcade Start Action Button */}
        <button
          onClick={onStart}
          className="group relative inline-flex items-center justify-center gap-3 px-12 py-4 sm:px-14 sm:py-5 rounded-2xl font-black text-xl sm:text-2xl text-slate-950 bg-gradient-to-b from-yellow-300 via-amber-400 to-amber-500 hover:from-yellow-200 hover:to-amber-400 shadow-2xl border-b-[6px] border-amber-700 border-t-2 border-yellow-100 transition-all hover:scale-105 active:translate-y-1 active:border-b-2 cursor-pointer"
        >
          <Play className="w-7 h-7 fill-slate-950" />
          <span>START RUN</span>
        </button>

        <p className="text-white/80 text-xs font-bold mt-3 tracking-wider">
          Press <kbd className="bg-white/20 px-2 py-0.5 rounded text-white font-mono">SPACE</kbd> or <kbd className="bg-white/20 px-2 py-0.5 rounded text-white font-mono">ENTER</kbd> to Run
        </p>
      </div>

      {/* Flat Control Hints Footer */}
      <div className="w-full flex flex-col items-center text-center pointer-events-auto">
        <div className="bg-slate-950/85 border border-white/15 px-6 py-2.5 rounded-2xl shadow-xl flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs sm:text-sm font-semibold text-gray-300">
          <div className="flex items-center gap-1.5">
            <span className="text-cyan-400 font-bold">A/D or ←/→</span>
            <span className="text-gray-400">Move</span>
          </div>
          <span className="text-white/20 hidden sm:inline">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-400 font-bold">W / ↑</span>
            <span className="text-gray-400">Jump</span>
          </div>
          <span className="text-white/20 hidden sm:inline">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400 font-bold">S / ↓</span>
            <span className="text-gray-400">Slide</span>
          </div>
          <span className="text-white/20 hidden sm:inline">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-pink-400 font-bold">SPACE</span>
            <span className="text-gray-400">Hoverboard</span>
          </div>
          <span className="text-white/20 hidden sm:inline">·</span>
          <div className="flex items-center gap-1.5">
            <span className="text-sky-400 font-bold">E / B / F</span>
            <span className="text-gray-400">Energy Items</span>
          </div>
          <span className="text-white/20 hidden sm:inline">·</span>
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="text-cyan-300/90 hover:text-cyan-200 underline underline-offset-2 font-bold cursor-pointer"
          >
            Privacy Policy
          </button>
        </div>
      </div>
    </div>
  );
};
