import React from 'react';
import { MapThemeId } from '../game/types';
import { MAP_CONFIGS } from '../game/materials';
import { Play, RotateCcw, Home, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../game/audio';

interface PauseModalProps {
  currentTheme: MapThemeId;
  onResume: () => void;
  onRestart: () => void;
  onHome: () => void;
  onSelectTheme: (theme: MapThemeId) => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  currentTheme,
  onResume,
  onRestart,
  onHome,
  onSelectTheme,
}) => {
  const [isMuted, setIsMuted] = React.useState(sound.getMuted());

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
  };

  const themes: MapThemeId[] = ['NEON_CITY', 'SUNSET_DESERT', 'SAKURA_GARDEN'];

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/80 select-none animate-in fade-in duration-150">
      <div className="relative w-full max-w-sm bg-gradient-to-b from-gray-900 to-black border border-white/20 rounded-3xl p-6 shadow-2xl text-center">
        <h2 className="text-2xl font-black text-white tracking-wide mb-6 uppercase">
          GAME PAUSED
        </h2>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3 mb-6">
          <button
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 text-black font-black text-base shadow-lg transition-transform active:scale-95 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-black" />
            <span>RESUME RUN (ESC)</span>
          </button>

          <button
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 transition-transform active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 text-yellow-300" />
            <span>RESTART</span>
          </button>

          <button
            onClick={handleToggleMute}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 transition-transform active:scale-95 cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>AUDIO: {isMuted ? 'MUTED' : 'ON'}</span>
          </button>

          <button
            onClick={onHome}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/15 transition-transform active:scale-95 cursor-pointer"
          >
            <Home className="w-4 h-4 text-pink-300" />
            <span>QUIT TO MENU</span>
          </button>
        </div>

        {/* Map Switcher */}
        <div>
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
            CHANGE WORLD MAP:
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
                      ? 'bg-white/20 border-white text-white shadow-md'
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
      </div>
    </div>
  );
};
