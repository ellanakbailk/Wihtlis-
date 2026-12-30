package com.wishlist.berdua;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Local plugin in the app module (not in node_modules, so Capacitor's
        // auto-discovery cannot see it) — register before super.onCreate(),
        // which builds the bridge. Handles ACTION_SEND shares from
        // TikTok / Instagram / Google Maps.
        registerPlugin(ShareIntentPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
