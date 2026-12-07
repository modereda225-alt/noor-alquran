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

const AUDIO_IDS = ["audioPlayer", "adhanAudio", "introAudio"];

let sdkReady = false;
let bannerVisible = false;
let sdkPromise = null;
let listenersAttached = false;

function setBannerHeight(height) {
  const safeHeight = Number.isFinite(Number(height)) ? Math.max(0, Number(height)) : 0;
  document.documentElement.style.setProperty("--ad-banner-height", safeHeight + "px");
}

function isAzkarTabActive() {
  const activeTab = document.querySelector(".tab.active");
  return Boolean(activeTab && activeTab.dataset.tab === "azkar");
}

function isAudioPlaying() {
  return AUDIO_IDS.some((id) => {
    const audio = document.getElementById(id);
    return audio && !audio.paused && !audio.ended;
  });
}

function shouldDisplayBanner() {
  return isAzkarTabActive() && !isAudioPlaying();
}

async function attachAdListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  await AdMob.addListener("bannerAdSizeChanged", (size) => {
    if (size && typeof size.height === "number") {
      setBannerHeight(size.height);
    }
  });

  await AdMob.addListener("bannerAdLoaded", () => {
    bannerVisible = true;
    if (!shouldDisplayBanner()) {
      AdMob.hideBanner().catch(() => {});
      bannerVisible = false;
      setBannerHeight(0);
    }
  });

  await AdMob.addListener("bannerAdFailedToLoad", (error) => {
    bannerVisible = false;
    setBannerHeight(0);
    console.warn("AdMob bannerAdFailedToLoad:", error);
  });
}

async function initializeAds() {
  if (Capacitor.getPlatform() !== "android") return false;
  if (sdkReady) return true;
  if (sdkPromise) return sdkPromise;

  sdkPromise = (async () => {
    try {
      await attachAdListeners();

      let consent = null;
      try {
        consent = await AdMob.requestConsentInfo();
        if (
          consent &&
          consent.isConsentFormAvailable &&
          consent.status === AdmobConsentStatus.REQUIRED
        ) {
          consent = await AdMob.showConsentForm();
        }
      } catch (consentError) {
        console.warn("AdMob consent check skipped:", consentError);
      }

      // Proceed even if status is UNKNOWN/REQUIRED during test builds so banner delivery can be verified
      if (
        consent &&
        consent.status &&
        consent.status !== AdmobConsentStatus.OBTAINED &&
        consent.status !== AdmobConsentStatus.NOT_REQUIRED
      ) {
        console.info("AdMob proceeding with consent status:", consent.status);
      }

      await AdMob.initialize();
      sdkReady = true;
      return true;
    } catch (error) {
      console.warn("AdMob initialization error:", error);
      return false;
    } finally {
      sdkPromise = null;
    }
  })();

  return sdkPromise;
}

async function hideBannerSafely() {
  if (bannerVisible) {
    try {
      await AdMob.hideBanner();
    } catch (error) {
      console.warn("AdMob hideBanner error:", error);
    }
    bannerVisible = false;
  }
  setBannerHeight(0);
}

async function updateBannerVisibility() {
  if (Capacitor.getPlatform() !== "android") return;

  if (!shouldDisplayBanner()) {
    await hideBannerSafely();
    return;
  }

  if (bannerVisible) return;

  const ready = await initializeAds();
  if (!ready) return;

  if (!shouldDisplayBanner()) {
    await hideBannerSafely();
    return;
  }

  try {
    await AdMob.showBanner({
      adId: TEST_BANNER_ID,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: true
    });
    bannerVisible = true;

    if (!shouldDisplayBanner()) {
      await hideBannerSafely();
    }
  } catch (error) {
    bannerVisible = false;
    setBannerHeight(0);
    console.warn("AdMob showBanner error:", error);
  }
}

function bindUiEvents() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      setTimeout(updateBannerVisibility, 0);
    });
  });

  AUDIO_IDS.forEach((id) => {
    const audio = document.getElementById(id);
    if (!audio) return;
    audio.addEventListener("play", updateBannerVisibility);
    audio.addEventListener("pause", updateBannerVisibility);
    audio.addEventListener("ended", updateBannerVisibility);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      updateBannerVisibility();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    bindUiEvents();
    updateBannerVisibility();
  });
} else {
  bindUiEvents();
  updateBannerVisibility();
}
