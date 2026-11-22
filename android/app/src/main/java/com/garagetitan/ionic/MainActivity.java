package com.garagetitan.ionic;

import android.os.Bundle;
import com.garagetitan.ionic.connect.GarageConnectPlugin;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(GarageConnectPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
