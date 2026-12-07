import { Capacitor } from "@capacitor/core";
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize
} from "@capacitor-community/admob";

const TEST_BANNER_ID = "ca-app-pub-3940256099942544/6300978111";
let sdkReady = false;
let sdkPromise = null;
let bannerPromise = null;
let bannerVisible = false;

function setBannerHeight(height) {
  const value = Number.isFinite(Number(height)) ? Math.max(0, Number(height)) : 0;
  document.documentElement.style.setProperty("--ad-banner-height", value + "px");
}

function report(message, isError = false) {
  let node = document.getElementById("admobStatus");
  if (!node) {
    const section = document.getElementById("azkar");
    if (!section) return;
    node = document.createElement("div");
    node.id = "admobStatus";
    node.style.cssText = "margin:10px 0;padding:9px 12px;border:1px solid #8c7742;border-radius:10px;background:#0c2119;color:#e4d8be;font-size:12px;text-align:center;direction:rtl";
    section.appendChild(node);
  }
  node.textContent = message;
  node.style.borderColor = isError ? "#b75b5b" : "#8c7742";
}

function isAudioPlaying() {
  return ["audioPlayer", "adhanAudio", "introAudio"].some(id => {
    const audio = document.getElementById(id);
    return !!audio && !audio.paused && !audio.ended;
  });
}

async function initializeAds() {
  if (Capacitor.getPlatform() !== "android") {
    report("الإعلانات تعمل داخل نسخة أندرويد فقط.", true);
    return false;
  }
  if (sdkReady) return true;
  if (sdkPromise) return sdkPromise;

  sdkPromise = (async () => {
    try {
      report("جاري التحقق من موافقة الإعلانات...");
      let consent = await AdMob.requestConsentInfo();

      if (consent?.isConsentFormAvailable && consent.status === AdmobConsentStatus.REQUIRED) {
        report("جاري عرض نموذج موافقة الإعلانات...");
        consent = await AdMob.showConsentForm();
      }

      if (!consent || consent.canRequestAds !== true) {
        report("لم تسمح إعدادات الموافقة بطلب الإعلانات حتى الآن. راجع إعدادات رسائل الخصوصية في AdMob.", true);
        console.warn("AdMob consent does not allow requests:", consent);
        return false;
      }

      report("تمت الموافقة. جاري تشغيل خدمة الإعلانات...");
      await AdMob.initialize();

      await AdMob.addListener("bannerAdSizeChanged", size => {
        if (size && size.height > 0) setBannerHeight(size.height);
      });
      await AdMob.addListener("bannerAdLoaded", () => {
        report("تم تحميل إعلان الاختبار بنجاح.");
        console.info("AdMob test banner loaded");
      });
      await AdMob.addListener("bannerAdFailedToLoad", error => {
        report("جوجل لم يحمّل الإعلان: " + (error?.message || JSON.stringify(error)), true);
        console.warn("AdMob banner failed to load:", error);
      });

      sdkReady = true;
      return true;
    } catch (error) {
      report("تعذر تشغيل AdMob: " + (error?.message || String(error)), true);
      console.error("AdMob initialization failed:", error);
      return false;
    } finally {
      sdkPromise = null;
    }
  })();

  return sdkPromise;
}

async function updateBannerVisibility() {
  if (Capacitor.getPlatform() !== "android") return;
  const activeTab = document.querySelector(".tab.active");
  const shouldShow = activeTab?.dataset.tab === "azkar" && !isAudioPlaying();

  if (!shouldShow) {
    if (bannerVisible) {
      try { await AdMob.hideBanner(); } catch (error) {
        console.warn("AdMob hide failed:", error);
      }
    }
    bannerVisible = false;
    setBannerHeight(0);
    return;
  }

  if (bannerVisible || bannerPromise) return;
  bannerPromise = (async () => {
    try {
      const ready = await initializeAds();
      if (!ready) return;
      if (document.querySelector(".tab.active")?.dataset.tab !== "azkar" || isAudioPlaying()) return;

      report("جاري طلب إعلان تجريبي من Google...");
      await AdMob.showBanner({
        adId: TEST_BANNER_ID,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER,
        margin: 0,
        isTesting: true
      });
      bannerVisible = true;
      report("تم إرسال طلب الإعلان. في انتظار رد Google...");
      if (document.querySelector(".tab.active")?.dataset.tab !== "azkar" || isAudioPlaying()) {
        await AdMob.hideBanner();
        bannerVisible = false;
        setBannerHeight(0);
      }
    } catch (error) {
      bannerVisible = false;
      setBannerHeight(0);
      report("فشل عرض الإعلان: " + (error?.message || String(error)), true);
      console.error("AdMob showBanner failed:", error);
    } finally {
      bannerPromise = null;
    }
  })();
  return bannerPromise;
}

// Delegated click handling is resilient to tab elements being recreated.
document.addEventListener("click", event => {
  const tab = event.target?.closest?.(".tab");
  if (tab) setTimeout(updateBannerVisibility, 150);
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

// Initial check plus a delayed retry in case the native Android view is not ready yet.
setTimeout(updateBannerVisibility, 1000);
