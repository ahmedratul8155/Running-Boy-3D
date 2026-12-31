import React, { useState } from 'react';
import { CharacterId, CharacterWardrobe, PlayerStats, WardrobeSlot } from '../game/types';
import {
  CHARACTERS,
  DEFAULT_WARDROBE,
  ENERGY_ITEMS,
  PANT_ITEMS,
  SHOE_ITEMS,
  TOP_ITEMS,
  getCharacterConfig,
  getWardrobeItemMeta,
  getWardrobeKey,
} from '../game/charactersData';
import { CharacterPreview3D } from './CharacterPreview3D';
import { X, ShoppingBag, Users, Zap, Check, Lock, PlayCircle } from 'lucide-react';

interface ShopModalProps {
  stats: PlayerStats;
  onClose: () => void;
  onSelectOrBuyCharacter: (id: CharacterId) => { ok: boolean; message: string };
  onSelectOrBuyWardrobeItem: (
    id: CharacterId,
    slot: WardrobeSlot,
    itemId: string
  ) => { ok: boolean; message: string };
  onBuyEnergyItem: (itemId: 'hoverboard' | 'energy_drink' | 'mega_battery' | 'jetpack_fuel') => boolean;
  onWatchRewardAd: () => Promise<boolean>;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  stats,
  onClose,
  onSelectOrBuyCharacter,
  onSelectOrBuyWardrobeItem,
  onBuyEnergyItem,
  onWatchRewardAd,
}) => {
  const [activeTab, setActiveTab] = useState<'CHARACTERS' | 'ENERGY'>('CHARACTERS');
  const [previewId, setPreviewId] = useState<CharacterId>(stats.selectedCharacter);
  const [activeSlot, setActiveSlot] = useState<WardrobeSlot>('top');
  const [previewWardrobe, setPreviewWardrobe] = useState<CharacterWardrobe>(
    stats.selectedWardrobes[stats.selectedCharacter] || { ...DEFAULT_WARDROBE }
  );
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const previewChar = getCharacterConfig(previewId);
  const isCharUnlocked = stats.unlockedCharacters.includes(previewId);
  const isCharEquipped = stats.selectedCharacter === previewId;
  const savedCharWardrobe = stats.selectedWardrobes[previewId] || DEFAULT_WARDROBE;

  const activeItemId = previewWardrobe[activeSlot];
  const activeItemMeta = getWardrobeItemMeta(activeSlot, activeItemId);
  const isItemUnlocked =
    isCharUnlocked &&
    (activeItemMeta.price === 0 ||
      stats.unlockedWardrobeItems.includes(getWardrobeKey(previewId, activeSlot, activeItemId)));
  const isItemEquipped = isCharEquipped && savedCharWardrobe[activeSlot] === activeItemId;

  const showToast = (text: string, ok: boolean) => {
    setFeedback({ text, ok });
    setTimeout(() => setFeedback(null), 2000);
  };

  const handleSelectCharacterTile = (id: CharacterId) => {
    setPreviewId(id);
    setPreviewWardrobe(stats.selectedWardrobes[id] || { ...DEFAULT_WARDROBE });
  };

  const handleSelectSlotItem = (slot: WardrobeSlot, itemId: string) => {
    setPreviewWardrobe((prev) => ({ ...prev, [slot]: itemId }));
  };

  const handlePrimaryAction = () => {
    if (!isCharUnlocked) {
      const res = onSelectOrBuyCharacter(previewId);
      showToast(res.message, res.ok);
      if (res.ok) {
        setPreviewWardrobe({ ...DEFAULT_WARDROBE });
      }
      return;
    }

    const res = onSelectOrBuyWardrobeItem(previewId, activeSlot, activeItemId);
    showToast(res.message, res.ok);
  };

  const handleBuyEnergy = (
    itemId: 'hoverboard' | 'energy_drink' | 'mega_battery' | 'jetpack_fuel',
    name: string,
    price: number
  ) => {
    const success = onBuyEnergyItem(itemId);
    if (success) {
      showToast(`Purchased ${name}!`, true);
    } else {
      showToast(`Need ${price} coins!`, false);
    }
  };

  const getStockCount = (itemId: 'hoverboard' | 'energy_drink' | 'mega_battery' | 'jetpack_fuel') => {
    if (itemId === 'hoverboard') return stats.hoverboardStock;
    if (itemId === 'energy_drink') return stats.energyDrinkStock;
    if (itemId === 'mega_battery') return stats.batteryStock;
    return stats.jetpackStock;
  };

  const slotItems =
    activeSlot === 'top' ? TOP_ITEMS : activeSlot === 'pant' ? PANT_ITEMS : SHOE_ITEMS;

  const ctaDisabled =
    isItemEquipped ||
    (!isCharUnlocked && stats.totalCoins < previewChar.price) ||
    (isCharUnlocked && !isItemUnlocked && stats.totalCoins < activeItemMeta.price);

  const ctaLabel = !isCharUnlocked
    ? `UNLOCK ${previewChar.name.toUpperCase()} — ${previewChar.price} 🪙`
    : isItemEquipped
    ? 'EQUIPPED'
    : isItemUnlocked
    ? `WEAR ${activeItemMeta.label.toUpperCase()}`
    : `BUY ${activeItemMeta.label.toUpperCase()} — ${activeItemMeta.price} 🪙`;

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/85 select-none">
      <div className="relative w-full max-w-5xl max-h-[94vh] flex flex-col bg-gradient-to-b from-slate-900 via-slate-950 to-black border border-white/20 rounded-3xl p-4 sm:p-6 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/20 border border-amber-400/40">
              <ShoppingBag className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black text-white tracking-wide uppercase leading-none">
                GEN Z DRIP SHOP
              </h2>
              <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                {CHARACTERS.length} Heroes · Shirts, Tees, Pants, Footwear & Suits
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={async () => {
                const ok = await onWatchRewardAd();
                if (ok) showToast('+150 Coins from AdMob Test Ad!', true);
              }}
              className="inline-flex items-center gap-1.5 bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 text-slate-950 font-black px-2.5 sm:px-3 py-1.5 rounded-xl text-xs border-b-2 border-emerald-800 shadow cursor-pointer"
              title="Watch Google AdMob Test Rewarded Ad"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>+150 🪙 AD</span>
            </button>

            <div className="inline-flex items-center gap-2 bg-slate-900 border border-amber-400/30 px-3.5 py-1.5 rounded-2xl">
              <span className="text-base">🪙</span>
              <span className="text-yellow-300 font-black text-base tabular-nums">
                {stats.totalCoins.toLocaleString()}
              </span>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-gray-300 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-2.5 mb-3 p-1 bg-black/50 rounded-2xl border border-white/10">
          <button
            onClick={() => setActiveTab('CHARACTERS')}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'CHARACTERS'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>HEROES & WARDROBE ({stats.unlockedCharacters.length}/{CHARACTERS.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('ENERGY')}
            className={`flex items-center justify-center gap-2 py-2 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'ENERGY'
                ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Zap className="w-4 h-4" />
            <span>ENERGY ITEMS</span>
          </button>
        </div>

        {/* Toast Feedback */}
        {feedback && (
          <div
            className={`mb-2.5 text-center text-xs font-black py-1.5 px-4 rounded-xl border ${
              feedback.ok
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                : 'bg-red-500/20 border-red-400/50 text-red-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* TAB 1: 10 GEN Z HEROES + MIX-AND-MATCH DRESS & FOOTWEAR */}
        {activeTab === 'CHARACTERS' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1 min-h-0 overflow-y-auto md:overflow-hidden">
            {/* Left: Live 3D Turntable + Top / Pant / Shoe Customizer */}
            <div className="md:col-span-6 flex flex-col justify-between bg-gradient-to-b from-slate-800/50 to-slate-950/90 border border-white/15 rounded-2xl p-4 relative">
              <div className="flex items-start justify-between z-10">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-cyan-400">
                    {previewChar.title}
                  </span>
                  <h3 className="text-xl font-black text-white leading-tight">{previewChar.name}</h3>
                </div>
                {isItemEquipped ? (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black">
                    EQUIPPED
                  </span>
                ) : isCharUnlocked && isItemUnlocked ? (
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-[10px] font-black">
                    OWNED
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-black">
                    {!isCharUnlocked ? previewChar.price : activeItemMeta.price} 🪙
                  </span>
                )}
              </div>

              {/* Real-Time 3D Canvas */}
              <div className="w-full h-40 sm:h-44 my-1">
                <CharacterPreview3D characterId={previewId} wardrobe={previewWardrobe} />
              </div>

              {/* Wardrobe Category Switcher: Top / Pant / Footwear */}
              <div className="grid grid-cols-3 gap-1.5 mb-2 p-1 bg-black/50 rounded-xl border border-white/10">
                {(
                  [
                    { id: 'top', label: '👕 TOP / DRESS' },
                    { id: 'pant', label: '👖 PANT' },
                    { id: 'shoe', label: '👟 FOOTWEAR' },
                  ] as { id: WardrobeSlot; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveSlot(tab.id)}
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-black tracking-wide transition-all cursor-pointer ${
                      activeSlot === tab.id
                        ? 'bg-cyan-500 text-slate-950 shadow'
                        : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Items inside Selected Slot */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 mb-3">
                {slotItems.map((item) => {
                  const owned =
                    isCharUnlocked &&
                    (item.price === 0 ||
                      stats.unlockedWardrobeItems.includes(
                        getWardrobeKey(previewId, activeSlot, item.id)
                      ));
                  const wearing = isCharEquipped && savedCharWardrobe[activeSlot] === item.id;
                  const inspecting = previewWardrobe[activeSlot] === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelectSlotItem(activeSlot, item.id)}
                      className={`flex flex-col items-start p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        inspecting
                          ? 'bg-cyan-500/25 border-cyan-400 text-white shadow'
                          : 'bg-black/40 border-white/10 text-gray-300 hover:bg-white/10'
                      }`}
                    >
                      <span className="text-[11px] font-black leading-tight truncate w-full">
                        {item.label}
                      </span>
                      <span
                        className={`text-[9px] font-bold mt-0.5 ${
                          wearing
                            ? 'text-emerald-300'
                            : owned
                            ? 'text-cyan-300'
                            : 'text-amber-300'
                        }`}
                      >
                        {wearing ? 'Wearing' : owned ? 'Owned' : `${item.price} 🪙`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Action CTA */}
              <button
                onClick={handlePrimaryAction}
                disabled={ctaDisabled}
                className={`w-full py-2.5 rounded-xl font-black text-xs sm:text-sm tracking-wide transition-all border-b-4 cursor-pointer ${
                  isItemEquipped
                    ? 'bg-emerald-600/30 border-emerald-800 text-emerald-300 cursor-default'
                    : isCharUnlocked && isItemUnlocked
                    ? 'bg-gradient-to-b from-cyan-400 to-blue-600 border-blue-800 text-white hover:from-cyan-300 active:translate-y-0.5'
                    : !ctaDisabled
                    ? 'bg-gradient-to-b from-yellow-300 to-amber-500 border-amber-700 text-slate-950 hover:from-yellow-200 active:translate-y-0.5'
                    : 'bg-white/10 border-white/5 text-gray-500 cursor-not-allowed'
                }`}
              >
                {ctaLabel}
              </button>
            </div>

            {/* Right: 10-Hero Roster Grid */}
            <div className="md:col-span-6 overflow-y-auto pr-1 grid grid-cols-2 gap-2.5 content-start max-h-[360px] md:max-h-[455px]">
              {CHARACTERS.map((char) => {
                const owned = stats.unlockedCharacters.includes(char.id);
                const selected = stats.selectedCharacter === char.id;
                const inspecting = previewId === char.id;
                const hexColor = `#${char.palette.hoodie.toString(16).padStart(6, '0')}`;
                const glowHex = `#${char.glowColor.toString(16).padStart(6, '0')}`;

                return (
                  <button
                    key={char.id}
                    onClick={() => handleSelectCharacterTile(char.id)}
                    className={`relative flex flex-col items-start text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                      inspecting
                        ? 'bg-white/15 border-cyan-400 ring-2 ring-cyan-400/50 shadow-lg'
                        : 'bg-white/5 hover:bg-white/10 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-2">
                      <div
                        className="w-7 h-7 rounded-lg border border-white/30 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${hexColor}, ${glowHex})`,
                        }}
                      />
                      {selected ? (
                        <Check className="w-4 h-4 text-emerald-400" />
                      ) : !owned ? (
                        <Lock className="w-3.5 h-3.5 text-amber-400" />
                      ) : null}
                    </div>

                    <span className="font-black text-white text-xs leading-tight truncate w-full">
                      {char.name}
                    </span>
                    <span className="text-[10px] text-gray-400 truncate w-full mb-1.5">
                      {char.title}
                    </span>

                    <div className="mt-auto">
                      {selected ? (
                        <span className="text-[10px] font-black text-emerald-400">EQUIPPED</span>
                      ) : owned ? (
                        <span className="text-[10px] font-bold text-cyan-300">OWNED</span>
                      ) : (
                        <span className="text-[10px] font-black text-amber-300">{char.price} 🪙</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: ENERGY ITEMS & POWERUPS */}
        {activeTab === 'ENERGY' && (
          <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 pr-1">
            {ENERGY_ITEMS.map((item) => {
              const stock = getStockCount(item.id);
              const canAfford = stats.totalCoins >= item.price;

              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between p-4 rounded-2xl bg-gradient-to-br ${item.colorClass} border shadow-lg`}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/15 flex items-center justify-center text-2xl shrink-0">
                      {item.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-black text-white text-sm sm:text-base truncate">
                          {item.name}
                        </h3>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-black/50 text-white shrink-0">
                          {item.hotkey}
                        </span>
                      </div>
                      <p className="text-xs text-gray-200/80 mt-0.5">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-3 border-t border-white/10">
                    <span className="text-xs font-black text-white">
                      IN BAG: <span className="text-yellow-300 tabular-nums">x{stock}</span>
                    </span>

                    <button
                      onClick={() => handleBuyEnergy(item.id, item.name, item.price)}
                      disabled={!canAfford}
                      className={`px-4 py-2 rounded-xl font-black text-xs border-b-2 transition-all cursor-pointer ${
                        canAfford
                          ? 'bg-gradient-to-b from-yellow-300 to-amber-500 border-amber-700 text-slate-950 hover:from-yellow-200 active:translate-y-0.5'
                          : 'bg-black/40 border-black/60 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      BUY {item.price} 🪙
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
