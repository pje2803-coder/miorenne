/**
 * AdMob helper for Capacitor (@capacitor-community/admob).
 *
 * Usage:
 *   import { initAdMob, showRewardedAd } from "@/lib/admob-helper";
 *   // On app start:
 *   await initAdMob();
 *   // When you need a rewarded ad:
 *   showRewardedAd(
 *     () => console.log("reward granted"),
 *     () => console.log("ad failed / skipped")
 *   );
 */

// ─── Test IDs (Google official) ──────────────────────────────────────────────
const ADMOB_APP_ID = "ca-app-pub-7340241068567074~7037530993"; // set in AndroidManifest
const REWARDED_AD_ID = "ca-app-pub-7340241068567074/5491323064";
// ─────────────────────────────────────────────────────────────────────────────

function isNative(): boolean {
  return !!(window as any).Capacitor?.isNativePlatform();
}

/** Initialize AdMob. Call once at app startup. */
export async function initAdMob(): Promise<void> {
  if (!isNative()) return; // browser: no-op
  try {
    const { AdMob } = await import("@capacitor-community/admob").catch(() => ({ AdMob: null }));
    if (!AdMob) return;
    await AdMob.initialize({
      requestTrackingAuthorization: false, // Android doesn't need ATT
      testingDevices: [],
      initializeForTesting: false, // we use Google's test IDs directly
    });
    console.log("[AdMob] initialized", ADMOB_APP_ID);
  } catch (e) {
    console.warn("[AdMob] initialize failed", e);
  }
}

/**
 * Show a rewarded video ad.
 * @param onRewardSuccess  Called when the user earns the reward.
 * @param onAdFailed       Called when the ad couldn't load or was dismissed early.
 */
export async function showRewardedAd(
  onRewardSuccess: () => void,
  onAdFailed: () => void
): Promise<void> {
  // ── Browser / web fallback ──────────────────────────────────────────────
  if (!isNative()) {
    console.log("[AdMob] browser mode — simulating reward in 2s");
    setTimeout(onRewardSuccess, 2000);
    return;
  }

  // ── Native (Android / iOS) ──────────────────────────────────────────────
  try {
    const admobModule = await import("@capacitor-community/admob").catch(() => null);
    if (!admobModule) { onAdFailed(); return; }
    const { AdMob, RewardAdPluginEvents } = admobModule;

    let rewardEarned = false;

    // Listen for reward event
    const rewardListener = await AdMob.addListener(
      RewardAdPluginEvents.Rewarded,
      () => {
        rewardEarned = true;
      }
    );

    // Listen for dismissal
    const dismissListener = await AdMob.addListener(
      RewardAdPluginEvents.Dismissed,
      () => {
        rewardListener.remove();
        dismissListener.remove();
        if (rewardEarned) {
          onRewardSuccess();
        } else {
          onAdFailed();
        }
      }
    );

    await AdMob.prepareRewardVideoAd({
      adId: REWARDED_AD_ID,
      isTesting: false, // using Google's official test ID
    });

    await AdMob.showRewardVideoAd();
  } catch (e) {
    console.error("[AdMob] showRewardedAd error", e);
    onAdFailed();
  }
}
