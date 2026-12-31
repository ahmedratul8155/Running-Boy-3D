import React, { useState } from 'react';
import { MapThemeId, PlayerStats } from '../game/types';
import { MAP_CONFIGS } from '../game/materials';
import { ADMOB_TEST_IDS, admob } from '../game/admob';
import { RotateCcw, Home, ShoppingBag, Trophy, Coins, MapPin, PlayCircle } from 'lucide-react';

interface GameOverModalProps {
  stats: PlayerStats;
  currentTheme: MapThemeId;
  onRestart: () => void;
  onHome: () => void;
  onOpenShop: () => void;
  onSelectTheme: (theme: MapThemeId) => void;
  onWatchRewardAd: () => Promise<boolean>;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  stats,
  currentTheme,
  onRestart,
  onHome,
  onOpenShop,
  onSelectTheme,
  onWatchRewardAd,
}) => {
  const [adClaimed, setAdClaimed] = useState(false);
  const [adLoading, setAdLoading] = useState(false);
  const isNewHigh = stats.score >= stats.highScore && stats.score > 0;
  const themes: MapThemeId[] = ['NEON_CITY', 'SUNSET_DESERT', 'SAKURA_GARDEN'];

  const handleRewardAd = async () => {
    if (adClaimed || adLoading) return;
    setAdLoading(true);
    const ok = await onWatchRewardAd();
    if (ok) setAdClaimed(true);
    setAdLoading(false);
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/85 select-none animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-gradient-to-b from-gray-900 to-black border-2 border-white/20 rounded-3xl p-6 sm:p-8 shadow-2xl text-center">
        {/* Banner */}
        <div className="inline-block px-6 py-1.5 rounded-full bg-red-600/90 text-white font-black text-sm tracking-widest uppercase mb-4 shadow-lg border border-red-400">
          RUN OVER
        </div>

        {isNewHigh && (
          <div className="mb-4 inline-flex items-center gap-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-black font-black px-4 py-1.5 rounded-2xl shadow-xl animate-bounce">
            <Trophy className="w-5 h-5 fill-black" />
            <span>NEW HIGH SCORE!</span>
          </div>
        )}

        {/* Score Readout */}
        <div className="mb-6">
          <p className="text-xs font-black text-gray-400 tracking-widest uppercase">FINAL SCORE</p>
          <p className="text-4xl sm:text-5xl font-black text-white tracking-tight tabular-nums mt-1">
            {stats.score.toLocaleString()}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col items-center">
            <div className="flex items-center gap-1 text-yellow-400 text-[11px] font-bold mb-1">
              <Coins className="w-3.5 h-3.5" />
              <span>COINS</span>
            </div>
            <span className="text-xl sm:text-2xl font-black text-yellow-300 tabular-nums">
              +{stats.coins}
            </span>
          </div>

          <div className="bg-white/5 border border-amber-400/25 rounded-2xl p-3 flex flex-col items-center">
            <div className="flex items-center gap-1 text-amber-300 text-[11px] font-bold mb-1">
              <Trophy className="w-3.5 h-3.5" />
              <span>HIGH COIN</span>
            </div>
            <span className="text-xl sm:text-2xl font-black text-amber-300 tabular-nums">
              {stats.highestCoins}
            </span>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-2xl p-3 flex flex-col items-center">
            <div className="flex items-center gap-1 text-cyan-400 text-[11px] font-bold mb-1">
              <MapPin className="w-3.5 h-3.5" />
              <span>DISTANCE</span>
            </div>
            <span className="text-xl sm:text-2xl font-black text-cyan-300 tabular-nums">
              {stats.distance}m
            </span>
          </div>
        </div>

        {/* Quick Map Switcher */}
        <div className="mb-6">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
            SWITCH WORLD MAP:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {themes.map((th) => {
              const cfg = MAP_CONFIGS[th];
              const isSelected = currentTheme === th;
              return (
                <button
                  key={th}
                  onClick={() => onSelectTheme(th)}
                  className={`py-2 px-1 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-white/20 border-white text-white shadow-md ring-1 ring-white/50'
                      : 'bg-black/40 border-white/10 text-gray-400 hover:text-white'
                  }`}
                >
                  <div className="text-base mb-0.5">
                    {th === 'NEON_CITY' ? '🗼' : th === 'SUNSET_DESERT' ? '🏛️' : '🏰'}
                  </div>
                  <div className="truncate">{cfg.name}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={handleRewardAd}
            disabled={adClaimed || adLoading}
            className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl font-black text-xs sm:text-sm border transition-all cursor-pointer ${
              adClaimed
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300 cursor-default'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white border-emerald-300/60 shadow-lg active:scale-95'
            }`}
          >
            <PlayCircle className="w-4 h-4" />
            <span>
              {adClaimed ? 'TEST AD REWARD CLAIMED (+150 🪙)' : 'WATCH TEST AD (+150 🪙)'}
            </span>
          </button>

          <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 text-black font-black text-lg shadow-xl transition-transform active:scale-95 cursor-pointer border border-yellow-200"
          >
            <RotateCcw className="w-5 h-5 stroke-[2.5]" />
            <span>RUN AGAIN</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenShop}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 transition-transform active:scale-95 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-cyan-300" />
              <span>Shop (🛹 {stats.hoverboardStock})</span>
            </button>

            <button
              onClick={onHome}
              className="flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 transition-transform active:scale-95 cursor-pointer"
            >
              <Home className="w-4 h-4 text-pink-300" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>

        {/* Google AdMob Test Banner Indicator (Web Preview) */}
        {!admob.isNative && (
          <div className="mt-4 py-1.5 px-3 rounded-xl bg-white/5 border border-white/10 text-[10px] font-mono text-gray-400 truncate">
            AdMob Test Banner: {ADMOB_TEST_IDS.android.banner}
          </div>
        )}
      </div>
    </div>
  );
};
