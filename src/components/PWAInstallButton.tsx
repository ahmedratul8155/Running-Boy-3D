import React, { useState } from 'react';
import { Download, Smartphone, Monitor, Apple, Copy, Check, X } from 'lucide-react';
import { DevicePlatform, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isMacSafari, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [activeTab, setActiveTab] = useState<DevicePlatform>(platform);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setActiveTab(platform);
    setShowGuide(true);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center gap-2 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 text-slate-950 font-black px-3.5 py-2.5 rounded-2xl shadow-xl border-b-4 border-emerald-800 border-t border-emerald-200/70 transition-all active:translate-y-0.5 active:border-b-2 cursor-pointer text-xs sm:text-sm"
        title="Install Running Boy on iPhone, Android, or PC"
      >
        <Download className="w-4 h-4 stroke-[2.5]" />
        <span>INSTALL APP</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-gradient-to-b from-slate-900 to-slate-950 border border-white/20 p-6 shadow-2xl text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black text-white">Install Running Boy</h3>
                <p className="text-xs text-gray-400 font-semibold">
                  Play offline fullscreen on iPhone, PC, or Android
                </p>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Platform Tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-black/50 rounded-2xl border border-white/10 mb-4">
              <button
                onClick={() => setActiveTab('ios')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'ios'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Apple className="w-3.5 h-3.5" />
                <span>iPhone</span>
              </button>
              <button
                onClick={() => setActiveTab('desktop')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'desktop'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>PC / Mac</span>
              </button>
              <button
                onClick={() => setActiveTab('android')}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  activeTab === 'android'
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Android</span>
              </button>
            </div>

            {isInIframe && (
              <div className="mb-4 p-3 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-xs text-amber-200 leading-relaxed">
                <strong>Tip:</strong> Embedded preview windows block browser install prompts. Open the <strong>Shared App URL</strong> directly in a new browser tab, then install using the steps below.
              </div>
            )}

            {activeTab === 'ios' && (
              <div className="space-y-2.5 text-sm text-gray-200 bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="font-black text-cyan-300 text-xs uppercase tracking-wider">
                  iPhone & iPad (Safari / iOS 16.4+)
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-gray-300">
                  <li>Open the app URL in <strong>Safari</strong> on your iPhone/iPad.</li>
                  <li>
                    Tap the <strong>Share</strong> icon (square with upward arrow) at the bottom/top bar.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </li>
                  <li>
                    Tap <strong>Add</strong> — Running Boy will launch fullscreen from your home screen!
                  </li>
                </ol>
              </div>
            )}

            {activeTab === 'desktop' && (
              <div className="space-y-2.5 text-sm text-gray-200 bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="font-black text-cyan-300 text-xs uppercase tracking-wider">
                  {isMacSafari ? 'Mac (Safari)' : 'Windows / Mac / Linux (Chrome or Edge)'}
                </p>
                {isMacSafari ? (
                  <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-gray-300">
                    <li>Open the app URL directly in <strong>Safari</strong>.</li>
                    <li>
                      Click <strong>File → Add to Dock</strong> in the top macOS menu bar (or click the Share button → <strong>Add to Dock</strong>).
                    </li>
                    <li>Click <strong>Add</strong> to install it on your Mac Dock.</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-gray-300">
                    <li>Open the app URL directly in <strong>Google Chrome</strong> or <strong>Microsoft Edge</strong>.</li>
                    <li>
                      Click the <strong>Install</strong> icon in the right side of the address bar (or click <strong>INSTALL APP</strong> directly on the page).
                    </li>
                    <li>
                      Or open Menu (<strong>⋮</strong>) → <strong>Cast, save, and share → Install Running Boy</strong>.
                    </li>
                  </ol>
                )}
              </div>
            )}

            {activeTab === 'android' && (
              <div className="space-y-2.5 text-sm text-gray-200 bg-white/5 border border-white/10 rounded-2xl p-4">
                <p className="font-black text-cyan-300 text-xs uppercase tracking-wider">
                  Android (Google Chrome)
                </p>
                <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-gray-300">
                  <li>Open the app URL directly in <strong>Chrome</strong>.</li>
                  <li>
                    Tap <strong>INSTALL APP</strong> on the Title Screen, or tap Menu (<strong>⋮</strong>) → <strong>Add to Home screen / Install app</strong>.
                  </li>
                  <li>Tap <strong>Install</strong> to add Running Boy to your app drawer.</li>
                </ol>
              </div>
            )}

            <div className="mt-4 flex items-center gap-2.5">
              <button
                onClick={handleCopyLink}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 py-2.5 text-xs font-black text-white cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-cyan-300" />}
                <span>{copied ? 'LINK COPIED!' : 'COPY APP URL'}</span>
              </button>
              <button
                onClick={() => setShowGuide(false)}
                className="flex-1 rounded-xl bg-gradient-to-b from-cyan-400 to-blue-600 py-2.5 text-xs font-black text-white hover:from-cyan-300 cursor-pointer"
              >
                DONE
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
