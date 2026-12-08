# Noor AlQuran Android / AdMob integration

This branch adds a native Android WebView shell and Google Mobile Ads + UMP consent flow.

- AdMob App ID: `ca-app-pub-9613864768280934~3488400318`
- Production banner unit: `ca-app-pub-9613864768280934/1484590485`
- Debug builds use Google's official test banner unit only.
- UMP consent is requested before ads; the app only loads ads when UMP reports `canRequestAds()`.
- Android application ID: `com.nooralquran.app`
- Current Web app URL configured in `MainActivity.java`: `https://modereda225-alt.github.io/noor-alquran/`

## Important release notes

1. Confirm GitHub Pages is enabled and that the URL above serves the existing Noor AlQuran website. If the app is hosted elsewhere, update `APP_URL`.
2. Build the debug APK and test it on a device. Debug APKs use Google's test ad unit, not the live publisher unit.
3. Before production distribution, review the AdMob privacy messages, app-ads.txt, privacy policy, Play Console declarations, and complete a signed release build.
4. This repository does not contain the signing key for the previously distributed APK. This project therefore cannot produce an update that installs over that APK until the original package name and signing key are recovered.
