import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize
} from "@capacitor-community/admob";

const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
// Production unit created in AdMob; enable after the test banner is verified:
// ca-app-pub-9613864768280934/4250817647

let sdkReady = false;
let bannerVisible = false;
let sdkPromise = null;

function setBannerHeight(height) {
  const safeHeight = Number.isFinite(Number(height)) ? Math.max(0, Number(height)) : 0;
  document.documentElement.style.setProperty("--ad-banner-height", safeHeight + "px");
}

async function initializeAds() {
  if (Capacitor.getPlatform() !== "android") return false;
  if (sdkReady) return true;
  if (sdkPromise) return sdkPromise;

  sdkPromise = (async () => {
    try {
      // Follow UMP's required order: request consent, show any required
      // form, then initialize the Mobile Ads SDK only when requests are allowed.
      let consent = await AdMob.requestConsentInfo();

      if (consent.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
        consent = await AdMob.showConsentForm();
      }

      if (!consent || consent.canRequestAds !== true) {
        console.info("AdMob: consent does not currently allow ad requests.", consent);
        return false;
      }

      await AdMob.initialize();

      await AdMob.addListener("bannerAdSizeChanged", size => {
        if (size && size.height) setBannerHeight(size.height);
      });
      await AdMob.addListener("bannerAdLoaded", () => {
        console.info("AdMob: test banner loaded.");
      });
      await AdMob.addListener("bannerAdFailedToLoad", error => {
        console.warn("AdMob: banner failed to load:", error);
      });

      sdkReady = true;
      return true;
    } catch (error) {
      console.warn("AdMob initialization skipped:", error);
      return false;
    } finally {
      sdkPromise = null;
    }
  })();

  return sdkPromise;
}

function isAudioPlaying() {
  return ["audioPlayer", "adhanAudio", "introAudio"].some(id => {
    const audio = document.getElementById(id);
    return audio && !audio.paused && !audio.ended;
  });
}

async function updateBannerVisibility() {
  if (Capacitor.getPlatform() !== "android") return;

  const activeTab = document.querySelector(".tab.active");
  const shouldShow = !!activeTab &&
    activeTab.dataset.tab === "azkar" &&
    !isAudioPlaying();

  if (!shouldShow) {
    if (bannerVisible) {
      try { await AdMob.hideBanner(); } catch (error) {
        console.warn("AdMob banner hide:", error);
      }
      bannerVisible = false;
    }
    setBannerHeight(0);
    return;
  }

  if (bannerVisible) return;
  const ready = await initializeAds();
  if (!ready) return;
  const stillShouldShow = document.querySelector('.tab.active')?.dataset.tab === 'azkar' && !isAudioPlaying();
  if (!stillShouldShow) return;

  try {
    await AdMob.showBanner({
      adId: TEST_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: true
    });
    bannerVisible = true;
    if (document.querySelector('.tab.active')?.dataset.tab !== 'azkar' || isAudioPlaying()) {
      await AdMob.hideBanner();
      bannerVisible = false;
      setBannerHeight(0);
    }
  } catch (error) {
    bannerVisible = false;
    setBannerHeight(0);
    console.warn("AdMob banner failed:", error);
  }
}

document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => setTimeout(updateBannerVisibility, 0));
});

["audioPlayer", "adhanAudio", "introAudio"].forEach(id => {
  const audio = document.getElementById(id);
  if (!audio) return;
  audio.addEventListener("play", updateBannerVisibility);
  audio.addEventListener("pause", updateBannerVisibility);
  audio.addEventListener("ended", updateBannerVisibility);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateBannerVisibility();
});
