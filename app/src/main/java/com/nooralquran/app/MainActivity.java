package com.nooralquran.app;

import android.app.Activity;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.TextView;

import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.MobileAds;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

public class MainActivity extends Activity {
    // The app's existing PWA is expected to be published at this GitHub Pages URL.
    private static final String APP_URL = "https://modereda225-alt.github.io/noor-alquran/";
    private ConsentInformation consentInformation;
    private LinearLayout root;
    private AdView bannerView;
    private boolean adsInitialized = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(android.graphics.Color.rgb(8, 27, 21));
        getWindow().setNavigationBarColor(android.graphics.Color.rgb(8, 27, 21));

        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(android.graphics.Color.rgb(8, 27, 21));

        WebView webView = new WebView(this);
        webView.getSettings().setJavaScriptEnabled(true);
        webView.getSettings().setDomStorageEnabled(true);
        webView.getSettings().setGeolocationEnabled(true);
        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient());
        root.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        setContentView(root);
        webView.loadUrl(APP_URL);
        requestConsent();
    }

    private void requestConsent() {
        consentInformation = UserMessagingPlatform.getConsentInformation(this);
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();

        consentInformation.requestConsentInfoUpdate(
                this,
                params,
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(
                        this,
                        formError -> {
                            if (consentInformation.canRequestAds()) initializeAdsOnce();
                        }),
                requestError -> {
                    // Never bypass consent. Ads are requested only if UMP says they are allowed.
                    if (consentInformation.canRequestAds()) initializeAdsOnce();
                });
    }

    private void initializeAdsOnce() {
        if (adsInitialized) return;
        adsInitialized = true;

        new Thread(() -> MobileAds.initialize(this, initializationStatus ->
                runOnUiThread(this::showBanner))).start();
    }

    private void showBanner() {
        if (isFinishing() || bannerView != null) return;

        bannerView = new AdView(this);
        bannerView.setAdUnitId(BuildConfig.BANNER_AD_UNIT_ID);
        bannerView.setAdSize(AdSize.BANNER);

        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        root.addView(bannerView, params);
        bannerView.loadAd(new AdRequest.Builder().build());
    }

    @Override
    protected void onDestroy() {
        if (bannerView != null) {
            bannerView.destroy();
            bannerView = null;
        }
        super.onDestroy();
    }
}
