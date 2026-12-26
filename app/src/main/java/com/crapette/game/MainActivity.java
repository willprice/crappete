package com.crapette.game;

import android.app.Activity;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebViewClient;

public class MainActivity extends Activity {
    private WebView table;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(0xff102d27);
        getWindow().setNavigationBarColor(0xff102d27);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        table = new WebView(this);
        table.setBackgroundColor(0xff102d27);
        if (Build.VERSION.SDK_INT >= 30) {
            table.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
                return insets;
            });
        }
        table.getSettings().setJavaScriptEnabled(true);
        table.getSettings().setDomStorageEnabled(true);
        table.getSettings().setAllowFileAccess(false);
        table.getSettings().setAllowContentAccess(false);
        table.addJavascriptInterface(new GameStorage(getSharedPreferences("game", MODE_PRIVATE)), "AndroidStorage");
        table.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, android.webkit.WebResourceRequest request) { return true; }
        });
        setContentView(table);
        table.loadUrl("file:///android_asset/index.html");
    }
    public static final class GameStorage {
        private final SharedPreferences preferences;
        GameStorage(SharedPreferences preferences) { this.preferences = preferences; }
        @JavascriptInterface public String getItem(String key) {
            return "crapette.game.v1".equals(key) ? preferences.getString(key, null) : null;
        }
        @JavascriptInterface public void setItem(String key, String value) {
            if ("crapette.game.v1".equals(key) && value != null && value.length() < 100000) {
                preferences.edit().putString(key, value).apply();
            }
        }
    }
    @Override public void onBackPressed() {
        table.evaluateJavascript("window.handleBack && window.handleBack()", value -> {
            if (!"true".equals(value)) super.onBackPressed();
        });
    }
}
