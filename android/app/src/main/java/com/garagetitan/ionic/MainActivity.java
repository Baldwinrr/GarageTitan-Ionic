package com.garagetitan.ionic;

import android.content.pm.ApplicationInfo;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import com.garagetitan.ionic.connect.GarageConnectPlugin;
import com.garagetitan.ionic.workspace.GaragePlatformPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GarageConnectPlugin.class);
        registerPlugin(GaragePlatformPlugin.class);
        super.onCreate(savedInstanceState);

        boolean debug = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        if (debug && "ranchu".equals(Build.HARDWARE) && getBridge() != null) {
            // Evita que el emulador reutilice fragmentos de la imagen durante la grabación.
            getBridge().getWebView().setLayerType(View.LAYER_TYPE_SOFTWARE, null);
        }
    }
}
