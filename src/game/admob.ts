import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  BannerAdOptions,
  BannerAdPosition,
  BannerAdSize,
} from '@capacitor-community/admob';

/**
 * Official Google AdMob Test Ad Unit IDs (safe fallback for development & testing).
 * For Google Play Store production, set VITE_ADMOB_TEST_MODE=false and provide
 * your live AdMob Unit IDs via environment variables / GitHub Secrets.
 */
export const ADMOB_TEST_IDS = {
  android: {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    appId: 'ca-app-pub-3940256099942544~1458002511',
    banner: 'ca-app-pub-3940256099942544/2934735716',
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
} as const;

const ENV = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

const ADMOB_LIVE_IDS = {
  android: {
    banner: ENV.VITE_ADMOB_ANDROID_BANNER || ADMOB_TEST_IDS.android.banner,
    interstitial: ENV.VITE_ADMOB_ANDROID_INTERSTITIAL || ADMOB_TEST_IDS.android.interstitial,
    rewarded: ENV.VITE_ADMOB_ANDROID_REWARDED || ADMOB_TEST_IDS.android.rewarded,
  },
  ios: {
    banner: ENV.VITE_ADMOB_IOS_BANNER || ADMOB_TEST_IDS.ios.banner,
    interstitial: ENV.VITE_ADMOB_IOS_INTERSTITIAL || ADMOB_TEST_IDS.ios.interstitial,
    rewarded: ENV.VITE_ADMOB_IOS_REWARDED || ADMOB_TEST_IDS.ios.rewarded,
  },
};

const hasProdAndroidIds = Boolean(
  ENV.VITE_ADMOB_ANDROID_BANNER &&
    ENV.VITE_ADMOB_ANDROID_INTERSTITIAL &&
    ENV.VITE_ADMOB_ANDROID_REWARDED
);

const IS_TESTING_MODE =
  ENV.VITE_ADMOB_TEST_MODE === 'true'
    ? true
    : ENV.VITE_ADMOB_TEST_MODE === 'false'
      ? false
      : !hasProdAndroidIds;

export type WebTestAdRequest = {
  kind: 'INTERSTITIAL' | 'REWARDED';
  onComplete: (rewarded: boolean) => void;
};

class AdMobService {
  private initialized = false;
  private bannerVisible = false;
  private gameOverCount = 0;
  private webAdListener: ((req: WebTestAdRequest | null) => void) | null = null;

  public get isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  private getIds() {
    return Capacitor.getPlatform() === 'ios' ? ADMOB_LIVE_IDS.ios : ADMOB_LIVE_IDS.android;
  }

  public registerWebAdOverlay(listener: (req: WebTestAdRequest | null) => void) {
    this.webAdListener = listener;
  }

  public async initialize(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    if (!this.isNative) return;

    try {
      await AdMob.initialize({
        initializeForTesting: IS_TESTING_MODE,
      });
      await this.preloadInterstitial();
      await this.preloadRewarded();
    } catch {
      // Ignore initialization errors on unsupported runtimes
    }
  }

  public async showBanner(): Promise<void> {
    if (!this.isNative || this.bannerVisible) return;
    try {
      const options: BannerAdOptions = {
        adId: this.getIds().banner,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: IS_TESTING_MODE,
      };
      await AdMob.showBanner(options);
      this.bannerVisible = true;
    } catch {
      // Ignore
    }
  }

  public async hideBanner(): Promise<void> {
    if (!this.isNative || !this.bannerVisible) return;
    try {
      await AdMob.hideBanner();
      this.bannerVisible = false;
    } catch {
      // Ignore
    }
  }

  private async preloadInterstitial(): Promise<void> {
    if (!this.isNative) return;
    try {
      await AdMob.prepareInterstitial({
        adId: this.getIds().interstitial,
        isTesting: IS_TESTING_MODE,
      });
    } catch {
      // Ignore
    }
  }

  private async preloadRewarded(): Promise<void> {
    if (!this.isNative) return;
    try {
      await AdMob.prepareRewardVideoAd({
        adId: this.getIds().rewarded,
        isTesting: IS_TESTING_MODE,
      });
    } catch {
      // Ignore
    }
  }

  public async maybeShowInterstitialOnGameOver(): Promise<void> {
    this.gameOverCount++;
    if (this.gameOverCount % 2 !== 0) return;

    if (this.isNative) {
      try {
        await AdMob.showInterstitial();
      } catch {
        // Ignore if not yet ready
      } finally {
        void this.preloadInterstitial();
      }
      return;
    }

    if (this.webAdListener) {
      this.webAdListener({
        kind: 'INTERSTITIAL',
        onComplete: () => {
          this.webAdListener?.(null);
        },
      });
    }
  }

  public showRewardedAd(): Promise<boolean> {
    return new Promise((resolve) => {
      if (this.isNative) {
        AdMob.showRewardVideoAd()
          .then((reward) => {
            resolve(!!reward);
          })
          .catch(() => {
            resolve(false);
          })
          .finally(() => {
            void this.preloadRewarded();
          });
        return;
      }

      if (this.webAdListener) {
        this.webAdListener({
          kind: 'REWARDED',
          onComplete: (rewarded) => {
            this.webAdListener?.(null);
            resolve(rewarded);
          },
        });
      } else {
        resolve(false);
      }
    });
  }
}

export const admob = new AdMobService();
