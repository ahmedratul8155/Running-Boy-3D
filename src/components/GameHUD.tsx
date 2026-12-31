import React from 'react';
import { PlayerStats, PowerupType } from '../game/types';
import { Pause, Volume2, VolumeX, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Zap } from 'lucide-react';
import { sound } from '../game/audio';

interface ActivePowerupItem {
  type: PowerupType;
  remaining: number;
  max: number;
}

interface GameHUDProps {
  stats: PlayerStats;
  activePowerups: ActivePowerupItem[];
  onPause: () => void;
  onActivateHoverboard: () => void;
  onActivateEnergyDrink: () => void;
  onActivateBattery: () => void;
  onActivateJetpack: () => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onJump: () => void;
  onSlide: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  stats,
  activePowerups,
  onPause,
  onActivateHoverboard,
  onActivateEnergyDrink,
  onActivateBattery,
  onActivateJetpack,
  onMoveLeft,
  onMoveRight,
  onJump,
  onSlide,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const hasHoverboardActive = activePowerups.some((p) => p.type === 'HOVERBOARD');
  const hasJetpackActive = activePowerups.some((p) => p.type === 'JETPACK');

  return (
    <div className="absolute inset-0 z-20 pointer-events-none select-none flex flex-col justify-between p-4 sm:p-6">
      {/* Top Perimeter Status Cluster */}
      <div className="flex items-start justify-between w-full gap-2">
        {/* Left: Score, Distance & Energy Overdrive Bar */}
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="flex items-center gap-2 bg-slate-950/85 border border-white/20 border-b-4 border-b-slate-800 px-3.5 py-1.5 rounded-2xl shadow-xl">
            <span className="text-[11px] font-black text-cyan-400 tracking-wider uppercase">SCORE</span>
            <span className="text-white font-black text-xl sm:text-2xl tabular-nums tracking-wide">
              {stats.score.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="bg-amber-400 text-slate-950 font-black px-2.5 py-0.5 rounded-xl text-xs shadow-md border-b-2 border-amber-700 tabular-nums">
              {stats.isOverdrive
                ? '⚡ 2X OVERDRIVE'
                : `+${Math.min(140, Math.floor(stats.distance / 100) * 10)}% SPD`}
            </div>
            <div className="bg-slate-950/75 border border-white/15 px-2.5 py-0.5 rounded-xl text-xs font-bold text-gray-200 tabular-nums">
              {stats.distance}m
            </div>
          </div>

          {/* Energy Meter */}
          <div className="flex items-center gap-2 bg-slate-950/80 border border-white/15 px-2.5 py-1 rounded-xl w-40 sm:w-48">
            <Zap className={`w-3.5 h-3.5 ${stats.isOverdrive ? 'text-yellow-300' : 'text-cyan-400'}`} />
            <div className="flex-1 h-2 bg-black/60 rounded-full overflow-hidden border border-white/10">
              <div
                className={`h-full transition-all duration-150 ${
                  stats.isOverdrive
                    ? 'bg-gradient-to-r from-yellow-300 via-amber-400 to-cyan-400'
                    : 'bg-gradient-to-r from-cyan-500 to-blue-400'
                }`}
                style={{ width: `${stats.energy}%` }}
              />
            </div>
            <span className="text-[10px] font-black text-cyan-200 tabular-nums">{stats.energy}%</span>
          </div>
        </div>

        {/* Center: Active Powerups Countdown */}
        {activePowerups.length > 0 && (
          <div className="hidden sm:flex items-center gap-2 pointer-events-auto flex-wrap justify-center">
            {activePowerups.map((p) => {
              const ratio = Math.max(0, p.remaining / p.max);
              let icon = '⚡';
              let badgeBg = 'bg-cyan-600/90';
              let borderColor = 'border-cyan-300';
              if (p.type === 'HOVERBOARD') {
                icon = '🛹';
                badgeBg = 'bg-pink-600/90';
                borderColor = 'border-pink-300';
              } else if (p.type === 'MAGNET') {
                icon = '🧲';
                badgeBg = 'bg-red-600/90';
                borderColor = 'border-red-300';
              } else if (p.type === 'SNEAKERS') {
                icon = '👟';
                badgeBg = 'bg-yellow-500/90 text-slate-950';
                borderColor = 'border-yellow-200';
              } else if (p.type === 'JETPACK') {
                icon = '🚀';
                badgeBg = 'bg-orange-600/90';
                borderColor = 'border-orange-300';
              } else if (p.type === 'MULTIPLIER') {
                icon = '⭐';
                badgeBg = 'bg-emerald-600/90';
                borderColor = 'border-emerald-300';
              } else if (p.type === 'OVERDRIVE') {
                icon = '⚡';
                badgeBg = 'bg-gradient-to-r from-cyan-500 to-amber-500 text-slate-950';
                borderColor = 'border-yellow-200';
              }

              return (
                <div
                  key={p.type}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-2xl ${badgeBg} border ${borderColor} text-white shadow-xl`}
                >
                  <span className="text-sm">{icon}</span>
                  <span className="text-xs font-black tabular-nums">{Math.ceil(p.remaining)}s</span>
                  <div className="w-8 h-1.5 bg-black/40 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-white transition-all duration-100"
                      style={{ width: `${ratio * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Right: Coins Counter, Highest Coin & Quick Control Buttons */}
        <div className="flex items-start gap-2 pointer-events-auto">
          <div className="flex flex-col items-end gap-1">
            <div className="flex items-center gap-2 bg-slate-950/85 border border-white/20 border-b-4 border-b-slate-800 px-3.5 py-1.5 rounded-2xl shadow-xl">
              <span className="text-lg">🪙</span>
              <span className="text-yellow-300 font-black text-lg sm:text-xl tabular-nums">
                {stats.coins.toLocaleString()}
              </span>
            </div>
            <div className="bg-slate-950/80 border border-amber-400/25 px-2.5 py-0.5 rounded-xl text-[11px] font-black text-amber-300 tabular-nums">
              BEST 🪙 {stats.highestCoins.toLocaleString()}
            </div>
          </div>

          <button
            onClick={handleToggleMute}
            className="p-2.5 bg-slate-950/85 hover:bg-slate-900 border border-white/20 border-b-4 border-b-slate-800 rounded-2xl text-white shadow-xl transition-transform active:scale-95 cursor-pointer"
            title="Toggle Sound"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
          </button>

          <button
            onClick={onPause}
            className="p-2.5 bg-slate-950/85 hover:bg-slate-900 border border-white/20 border-b-4 border-b-slate-800 rounded-2xl text-white shadow-xl transition-transform active:scale-95 cursor-pointer"
            title="Pause Game (Esc)"
          >
            <Pause className="w-5 h-5 text-cyan-300" />
          </button>
        </div>
      </div>

      {/* Bottom Perimeter: Touch Controls + Energy Quick-Use Deck */}
      <div className="flex items-end justify-between w-full pointer-events-auto mt-auto gap-2">
        {/* Mobile On-Screen D-Pad */}
        <div className="flex items-center gap-1.5 bg-slate-950/75 border border-white/15 p-2 rounded-2xl shadow-xl sm:hidden">
          <button
            onClick={onMoveLeft}
            className="p-2.5 bg-white/10 active:bg-white/30 rounded-xl text-white transition-transform active:scale-90 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex flex-col gap-1.5">
            <button
              onClick={onJump}
              className="p-2.5 bg-white/10 active:bg-white/30 rounded-xl text-white transition-transform active:scale-90 cursor-pointer"
            >
              <ArrowUp className="w-5 h-5" />
            </button>
            <button
              onClick={onSlide}
              className="p-2.5 bg-white/10 active:bg-white/30 rounded-xl text-white transition-transform active:scale-90 cursor-pointer"
            >
              <ArrowDown className="w-5 h-5" />
            </button>
          </div>
          <button
            onClick={onMoveRight}
            className="p-2.5 bg-white/10 active:bg-white/30 rounded-xl text-white transition-transform active:scale-90 cursor-pointer"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Energy Items & Hoverboard Action Bar */}
        <div className="ml-auto flex items-center gap-2 flex-wrap justify-end">
          {/* Energy Drink (E) */}
          <button
            onClick={onActivateEnergyDrink}
            disabled={stats.isOverdrive || stats.energyDrinkStock <= 0}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-b-4 shadow-xl transition-all cursor-pointer ${
              stats.energyDrinkStock > 0 && !stats.isOverdrive
                ? 'bg-gradient-to-b from-cyan-500 to-blue-700 border-cyan-300 border-b-blue-900 text-white active:translate-y-0.5'
                : 'bg-slate-950/60 border-white/10 border-b-slate-900 text-gray-500 cursor-not-allowed opacity-55'
            }`}
            title="Turbo Energy Drink (E)"
          >
            <span className="text-lg">⚡</span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[10px] font-black">OVERDRIVE</span>
              <span className="text-[10px] text-cyan-100 font-bold">x{stats.energyDrinkStock} (E)</span>
            </div>
          </button>

          {/* Mega Battery (B) */}
          <button
            onClick={onActivateBattery}
            disabled={stats.batteryStock <= 0}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-b-4 shadow-xl transition-all cursor-pointer ${
              stats.batteryStock > 0
                ? 'bg-gradient-to-b from-emerald-500 to-teal-700 border-emerald-300 border-b-teal-900 text-white active:translate-y-0.5'
                : 'bg-slate-950/60 border-white/10 border-b-slate-900 text-gray-500 cursor-not-allowed opacity-55'
            }`}
            title="Mega Magnet Battery (B)"
          >
            <span className="text-lg">🔋</span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[10px] font-black">MAGNET+2X</span>
              <span className="text-[10px] text-emerald-100 font-bold">x{stats.batteryStock} (B)</span>
            </div>
          </button>

          {/* Jetpack Fuel (F) */}
          <button
            onClick={onActivateJetpack}
            disabled={hasJetpackActive || stats.jetpackStock <= 0}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-2xl border border-b-4 shadow-xl transition-all cursor-pointer ${
              stats.jetpackStock > 0 && !hasJetpackActive
                ? 'bg-gradient-to-b from-orange-500 to-red-700 border-orange-300 border-b-red-900 text-white active:translate-y-0.5'
                : 'bg-slate-950/60 border-white/10 border-b-slate-900 text-gray-500 cursor-not-allowed opacity-55'
            }`}
            title="Rocket Jetpack Fuel (F)"
          >
            <span className="text-lg">🚀</span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[10px] font-black">JETPACK</span>
              <span className="text-[10px] text-orange-100 font-bold">x{stats.jetpackStock} (F)</span>
            </div>
          </button>

          {/* Hoverboard (Space) */}
          <button
            onClick={onActivateHoverboard}
            disabled={hasHoverboardActive || stats.hoverboardStock <= 0}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border border-b-4 shadow-xl transition-all cursor-pointer ${
              hasHoverboardActive
                ? 'bg-pink-600 border-pink-300 border-b-pink-900 text-white'
                : stats.hoverboardStock > 0
                ? 'bg-gradient-to-b from-pink-500 to-purple-700 border-pink-300 border-b-purple-900 text-white active:translate-y-0.5'
                : 'bg-slate-950/60 border-white/10 border-b-slate-900 text-gray-500 cursor-not-allowed opacity-55'
            }`}
            title="Hoverboard Shield (Space)"
          >
            <span className="text-lg">🛹</span>
            <div className="flex flex-col text-left leading-tight">
              <span className="text-[10px] font-black">
                {hasHoverboardActive ? 'SHIELD ON' : 'HOVERBOARD'}
              </span>
              <span className="text-[10px] text-pink-100 font-bold">
                {hasHoverboardActive ? 'ACTIVE' : `x${stats.hoverboardStock} (Space)`}
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
