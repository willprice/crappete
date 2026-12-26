package com.crapette.game;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView table;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff102d27);
        getWindow().setNavigationBarColor(0xff102d27);
        table = new WebView(this);
        table.setBackgroundColor(0xff102d27);
        table.getSettings().setJavaScriptEnabled(true);
        table.getSettings().setDomStorageEnabled(true);
        table.getSettings().setAllowFileAccess(false);
        table.getSettings().setAllowContentAccess(false);
        table.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) { return true; }
        });
        setContentView(table);
        table.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        table.evaluateJavascript("window.handleBack && window.handleBack()", value -> {
            if (!"true".equals(value)) super.onBackPressed();
        });
    }
}
