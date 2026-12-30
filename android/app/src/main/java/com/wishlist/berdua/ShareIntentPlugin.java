package com.wishlist.berdua;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Receives text shared into Wishlist Berdua from TikTok / Instagram /
 * Google Maps / any app using ACTION_SEND (text/plain) — see the
 * intent-filter on MainActivity in AndroidManifest.xml.
 *
 * JS usage (www/app.js):
 *   const { ShareIntent } = window.Capacitor.Plugins;
 *   const { text } = await ShareIntent.getSharedText();   // pending share, then cleared
 *   await ShareIntent.addListener('shareIntentReceived', ({text}) => { ... });
 */
@CapacitorPlugin(name = "ShareIntent")
public class ShareIntentPlugin extends Plugin {

    private static String pendingText = null;
    private static String pendingSubject = null;
    private static long pendingAt = 0L;

    @Override
    public void load() {
        // Cold start: the activity was launched by an ACTION_SEND intent.
        if (getActivity() != null) {
            absorb(getActivity().getIntent());
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        // Warm start (singleTask): app already running, new share arrives.
        absorb(intent);
    }

    private void absorb(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action)) return;

        String type = intent.getType();
        if (type != null && !type.startsWith("text/")) return;

        String text = intent.getStringExtra(Intent.EXTRA_TEXT);
        if (text == null || text.trim().isEmpty()) {
            text = intent.getStringExtra(Intent.EXTRA_TITLE);
        }
        if (text == null || text.trim().isEmpty()) return;

        String subject = intent.getStringExtra(Intent.EXTRA_SUBJECT);
        pendingText = text.trim();
        pendingSubject = subject;
        pendingAt = System.currentTimeMillis();

        JSObject payload = new JSObject();
        payload.put("text", pendingText);
        payload.put("subject", pendingSubject != null ? pendingSubject : "");
        payload.put("at", pendingAt);
        // Retain until a JS listener consumes it, so a share that arrives
        // before the WebView page (and its listener) is ready is not lost.
        notifyListeners("shareIntentReceived", payload, true);
    }

    @PluginMethod
    public void getSharedText(PluginCall call) {
        JSObject ret = new JSObject();
        if (pendingText != null) {
            ret.put("text", pendingText);
            ret.put("subject", pendingSubject != null ? pendingSubject : "");
            ret.put("at", pendingAt);
        }
        pendingText = null;
        pendingSubject = null;
        call.resolve(ret);
    }

    @PluginMethod
    public void clearSharedText(PluginCall call) {
        pendingText = null;
        pendingSubject = null;
        call.resolve();
    }
}
