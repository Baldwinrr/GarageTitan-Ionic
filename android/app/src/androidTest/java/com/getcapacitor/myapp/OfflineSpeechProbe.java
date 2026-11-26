package com.getcapacitor.myapp;

import static org.junit.Assert.assertTrue;
import static org.junit.Assume.assumeTrue;

import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.speech.ModelDownloadListener;
import android.speech.RecognitionSupport;
import android.speech.RecognitionSupportCallback;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.Test;
import org.junit.runner.RunWith;

@RunWith(AndroidJUnit4.class)
public final class OfflineSpeechProbe {
    @Test public void reportLocalSpanishModels() throws Exception {
        Instrumentation runner = InstrumentationRegistry.getInstrumentation();
        Context context = runner.getTargetContext();
        if (Build.VERSION.SDK_INT < 33) { assumeTrue(false); return; }
        assumeTrue(SpeechRecognizer.isOnDeviceRecognitionAvailable(context));
        String language = InstrumentationRegistry.getArguments().getString("probeLanguage", "es-ES");
        boolean download = "true".equals(InstrumentationRegistry.getArguments().getString("downloadModel"));
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, language)
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        CountDownLatch finished = new CountDownLatch(1);
        AtomicReference<SpeechRecognizer> instance = new AtomicReference<>();
        runner.runOnMainSync(() -> {
            SpeechRecognizer recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(context);
            instance.set(recognizer);
            recognizer.checkRecognitionSupport(intent, context.getMainExecutor(), new RecognitionSupportCallback() {
                @Override public void onSupportResult(RecognitionSupport result) {
                    String text = "idioma=" + language + " instalados=" + result.getInstalledOnDeviceLanguages()
                        + " disponibles=" + result.getSupportedOnDeviceLanguages() + " pendientes=" + result.getPendingOnDeviceLanguages();
                    note(runner, text);
                    boolean supported = result.getSupportedOnDeviceLanguages().contains(language);
                    if (!download || !supported || Build.VERSION.SDK_INT < 34) { finished.countDown(); return; }
                    recognizer.triggerModelDownload(intent, context.getMainExecutor(), new ModelDownloadListener() {
                        @Override public void onProgress(int percent) { note(runner, "progreso de descarga: " + percent); }
                        @Override public void onSuccess() { note(runner, "modelo instalado"); finished.countDown(); }
                        @Override public void onScheduled() { note(runner, "descarga programada por el proveedor"); finished.countDown(); }
                        @Override public void onError(int error) { note(runner, "descarga rechazada: " + error); finished.countDown(); }
                    });
                }
                @Override public void onError(int error) { note(runner, "consulta no disponible: " + error); finished.countDown(); }
            });
        });
        try { assertTrue("El proveedor local no respondió a la consulta", finished.await(30, TimeUnit.SECONDS)); }
        finally { runner.runOnMainSync(() -> instance.get().destroy()); }
    }

    private static void note(Instrumentation runner, String text) {
        Bundle status = new Bundle();
        status.putString("stream", "\n" + text + "\n");
        runner.sendStatus(0, status);
    }
}
