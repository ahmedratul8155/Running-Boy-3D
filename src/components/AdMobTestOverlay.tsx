import React, { useEffect, useState } from 'react';
import { ADMOB_TEST_IDS, WebTestAdRequest } from '../game/admob';
import { X, PlayCircle, Award } from 'lucide-react';

interface AdMobTestOverlayProps {
  request: WebTestAdRequest | null;
}

export const AdMobTestOverlay: React.FC<AdMobTestOverlayProps> = ({ request }) => {
  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!request) return;
    const initial = request.kind === 'REWARDED' ? 3 : 2;
    setCountdown(initial);

    const timer = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [request]);

  if (!request) return null;

  const isRewarded = request.kind === 'REWARDED';
  const adUnitId = isRewarded
    ? ADMOB_TEST_IDS.android.rewarded
    : ADMOB_TEST_IDS.android.interstitial;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 select-none">
      <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-slate-900 to-black border-2 border-cyan-400/40 p-6 shadow-2xl text-center">
        <div className="flex items-center justify-between mb-4">
          <span className="px-2.5 py-0.5 rounded-lg bg-amber-400 text-slate-950 font-black text-[10px] tracking-wider uppercase">
            GOOGLE ADMOB TEST AD
          </span>
          <button
            onClick={() => request.onComplete(isRewarded && countdown === 0)}
            disabled={countdown > 0}
            className={`px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1 transition-all ${
              countdown > 0
                ? 'bg-white/10 text-gray-400 cursor-not-allowed'
                : 'bg-white/20 hover:bg-white/30 text-white cursor-pointer'
            }`}
          >
            {countdown > 0 ? (
              <span>Close in {countdown}s</span>
            ) : (
              <>
                <X className="w-3.5 h-3.5" />
                <span>{isRewarded ? 'Claim & Close' : 'Close Ad'}</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 border border-white/15 p-6 mb-4">
          {isRewarded ? (
            <Award className="w-12 h-12 text-yellow-300 mx-auto mb-2" />
          ) : (
            <PlayCircle className="w-12 h-12 text-cyan-300 mx-auto mb-2" />
          )}
          <h3 className="text-lg font-black text-white">
            {isRewarded ? 'Rewarded Video Test Ad' : 'Interstitial Test Ad'}
          </h3>
          <p className="text-xs text-gray-300 mt-1">
            {isRewarded
              ? 'Simulated Google AdMob Rewarded Ad for Web Preview (+150 Coins).'
              : 'Simulated Google AdMob Interstitial Ad for Web Preview.'}
          </p>
          <p className="mt-3 text-[10px] font-mono text-cyan-300/80 break-all bg-black/40 px-2 py-1 rounded-lg">
            Unit ID: {adUnitId}
          </p>
        </div>

        {isRewarded && countdown === 0 && (
          <button
            onClick={() => request.onComplete(true)}
            className="w-full py-3 rounded-2xl bg-gradient-to-r from-yellow-400 to-amber-500 text-slate-950 font-black text-sm shadow-xl cursor-pointer hover:from-yellow-300"
          >
            CLAIM +150 COINS
          </button>
        )}
      </div>
    </div>
  );
};
