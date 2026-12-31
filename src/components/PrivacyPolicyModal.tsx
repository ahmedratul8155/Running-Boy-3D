import React from 'react';
import { ShieldCheck, X } from 'lucide-react';

interface PrivacyPolicyModalProps {
  onClose: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({ onClose }) => {
  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 select-text">
      <div className="relative w-full max-w-xl max-h-[85vh] flex flex-col bg-slate-900 border border-white/15 rounded-2xl shadow-2xl text-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-slate-950/80">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-cyan-400" />
            <h2 className="text-lg font-black text-white tracking-wide">Privacy Policy</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
            aria-label="Close Privacy Policy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-sm leading-relaxed text-slate-300">
          <p className="text-xs text-slate-400">
            App: <span className="text-white font-semibold">Running Boy</span> · Package:{' '}
            <code className="text-cyan-300">com.runningboy.game</code>
          </p>

          <section className="space-y-1.5">
            <h3 className="font-bold text-amber-300">1. Local Gameplay Storage</h3>
            <p>
              Running Boy does not require an account or login. Your high scores, highest coin record, coin balance, unlocked characters, and power-up inventory are saved locally on your device.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-amber-300">2. Google AdMob Advertising</h3>
            <p>
              Mobile app builds use Google AdMob for banner, interstitial, and optional rewarded ads. AdMob may access your device Advertising ID (AD_ID), approximate location derived from IP, and ad interaction metrics to deliver and measure ads.
            </p>
            <p className="text-xs text-slate-400">
              You can reset or limit personalized ads in your device settings (Android: Settings → Google → Ads).
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-bold text-amber-300">3. Children&apos;s Privacy</h3>
            <p>
              We do not knowingly collect names, email addresses, or personal contact data from players.
            </p>
          </section>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Full hosted version available at /privacy.html</span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
