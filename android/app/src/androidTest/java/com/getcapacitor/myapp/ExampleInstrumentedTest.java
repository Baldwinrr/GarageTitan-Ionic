package com.getcapacitor.myapp;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import android.content.Context;
import android.content.pm.PackageManager;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import com.garagetitan.ionic.MainActivity;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public final class ExampleInstrumentedTest {
    @Test public void applicationIdentityAndPrivateFileProvider() throws Exception {
        Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();
        String id = context.getPackageName();
        assertEquals("com.garagetitan.ionic.evolution", id);
        var provider = context.getPackageManager().resolveContentProvider(id + ".fileprovider", PackageManager.GET_META_DATA);
        assertTrue(provider != null && provider.grantUriPermissions);
        assertFalse(provider.exported);
    }

    @Test public void productionWebAssetsStartAndExposeGaragePlatform() throws Exception {
        try (var scenario = ActivityScenario.launch(MainActivity.class)) {
            AtomicReference<String> response = new AtomicReference<>();
            long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(18);
            while (System.nanoTime() < deadline) {
                CountDownLatch evaluated = new CountDownLatch(1);
                scenario.onActivity(activity -> {
                    WebView web = activity.getBridge().getWebView();
                    web.evaluateJavascript(
                        "Boolean(document.querySelector('gt-app gt-overview h1')?.textContent.trim()==='Inicio'"
                            + " && window.Capacitor?.isPluginAvailable('GaragePlatform')"
                            + " && window.Capacitor?.isPluginAvailable('GarageConnect'))",
                        value -> { response.set(value); evaluated.countDown(); });
                });
                if (evaluated.await(2, TimeUnit.SECONDS) && "true".equals(response.get())) return;
                Thread.sleep(200);
            }
            assertEquals("Angular, Ionic y ambos puentes deben arrancar", "true", response.get());
        }
    }
}
