package com.salgoudfb.tutu.tv;

import android.app.Activity;
import android.os.Bundle;
import android.text.InputType;
import android.view.*;
import android.view.inputmethod.*;
import android.webkit.*;
import android.widget.*;
import java.io.ByteArrayInputStream;

public final class GameActivity extends Activity {
    private WebView game;
    private String address;
    private FrameLayout root;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(0xff103639);
        setContentView(root);
        address = getPreferences(0).getString("address", "");
        if (Host.parse(address) == null) setup(false);
        else play();
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }

    private void setup(boolean failed) {
        closeGame();
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_HIDDEN);
        LinearLayout form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setGravity(Gravity.CENTER_HORIZONTAL);
        root.removeAllViews();
        root.addView(form, new FrameLayout.LayoutParams(
            Math.min(dp(490), getResources().getDisplayMetrics().widthPixels * 8 / 10),
            ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        TextView title = new TextView(this);
        title.setText("Tutu & Trouble");
        title.setTextSize(34);
        title.setTextColor(0xffffdf93);
        form.addView(title);
        TextView hint = new TextView(this);
        hint.setGravity(Gravity.CENTER);
        hint.setTextSize(17);
        hint.setPadding(0, dp(12), 0, dp(12));
        hint.setText(failed ? "Can't reach Ghostwater. Check the game server, address and home network."
            : "Enter Ghostwater’s local IP. Then scan the TV code with a phone on your home Wi-Fi.");
        form.addView(hint);
        final EditText field = new EditText(this);
        field.setSingleLine();
        field.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        field.setHint("Local IP or IP:port (default 8090)");
        field.setText(address);
        field.setSelectAllOnFocus(true);
        field.setImeOptions(EditorInfo.IME_ACTION_GO);
        form.addView(field, -1, -2);
        final Button go = new Button(this);
        go.setText(failed ? "Retry" : "Play");
        form.addView(go, -1, -2);
        go.setOnClickListener(v -> {
            String input = field.getText().toString().trim();
            if (Host.parse(input) == null) {
                hint.setText("Use a private IPv4 address, with an optional port. Leave out http:// and /tv.");
                field.requestFocus();
                return;
            }
            ((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE))
                .hideSoftInputFromWindow(field.getWindowToken(), 0);
            address = input;
            play();
        });
        field.setOnEditorActionListener((v, action, event) -> {
            if (action != EditorInfo.IME_ACTION_GO && action != EditorInfo.IME_ACTION_DONE) return false;
            return go.performClick();
        });
        if (address.isEmpty()) field.requestFocus();
        else go.requestFocus();
    }

    private void play() {
        final String origin = "http://" + Host.parse(address);
        final WebView view = new WebView(this);
        game = view;
        WebSettings settings = view.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        view.setBackgroundColor(0xff103639);
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, String url) {
                return !url.startsWith(origin + "/");
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req) {
                String url = req.getUrl().toString();
                if (url.startsWith(origin + "/") || url.startsWith("data:") || url.startsWith("blob:")) return null;
                return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
            }
            private void fail(WebResourceRequest req) {
                if (req.isForMainFrame() || "/tv.js".equals(req.getUrl().getPath()))
                    view.post(() -> { if (view == game) setup(true); });
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest req, WebResourceError e) { fail(req); }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest req, WebResourceResponse r) { fail(req); }
            @Override public void onPageFinished(WebView w, String url) {
                if (view == game) view.evaluateJavascript("typeof window.tutuBack === 'function'", result -> {
                    if (view == game && "true".equals(result))
                        getPreferences(0).edit().putString("address", address).apply();
                });
            }
        });
        root.removeAllViews();
        root.addView(view);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        view.requestFocus();
        view.loadUrl(origin + "/tv?res=720");
    }

    @Override public void onBackPressed() {
        final WebView view = game;
        if (view == null) { finish(); return; }
        view.evaluateJavascript("window.tutuBack && window.tutuBack()", result -> {
            if (view == game && !"true".equals(result)) setup(false);
        });
    }

    private void closeGame() {
        WebView old = game;
        game = null;
        if (old != null) {
            root.removeView(old);
            old.destroy();
        }
    }

    @Override protected void onPause() {
        if (game != null) game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (game != null) game.onResume();
    }
    @Override protected void onDestroy() {
        closeGame();
        super.onDestroy();
    }
}
