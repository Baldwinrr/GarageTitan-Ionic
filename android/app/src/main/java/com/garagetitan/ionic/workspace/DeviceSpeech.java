package com.garagetitan.ionic.workspace;

import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PluginCall;
import java.util.List;

final class DeviceSpeech {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable timeout = () -> finish(null, "El servicio tarda demasiado. Puedes escribir el registro.");
    private SpeechRecognizer recognizer;
    private PluginCall active;

    void start(Context context, PluginCall call, Intent intent) {
        if (active != null) { call.reject("Ya se está usando el micrófono."); return; }
        if (Build.VERSION.SDK_INT < 31 || !SpeechRecognizer.isOnDeviceRecognitionAvailable(context)) {
            call.reject("Android no ofrece reconocimiento integrado. Desmarca «Sin conexión» para usar el proveedor del sistema.");
            return;
        }
        active = call;
        try {
            SpeechRecognizer instance = SpeechRecognizer.createOnDeviceSpeechRecognizer(context);
            recognizer = instance;
            instance.setRecognitionListener(new RecognitionListener() {
                @Override public void onResults(Bundle result) {
                    if (recognizer != instance) return;
                    List<String> choices = result == null ? null : result.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String text = choices == null ? null : choices.stream().filter(item -> item != null && !item.trim().isEmpty()).findFirst().orElse(null);
                    finish(text, text == null ? "El reconocedor no devolvió palabras. Puedes volver a dictar o escribir." : null);
                }

                @Override public void onError(int code) {
                    if (recognizer != instance) return;
                    String message = switch (code) {
                        case SpeechRecognizer.ERROR_NO_MATCH, SpeechRecognizer.ERROR_SPEECH_TIMEOUT -> "No se reconoció voz. Puedes volver a dictar o escribir.";
                        case SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED, SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE -> "El idioma no está disponible sin conexión. Elige otro español o usa el proveedor del sistema.";
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS, SpeechRecognizer.ERROR_AUDIO -> "No se pudo acceder al micrófono. Puedes escribir el registro.";
                        default -> "El reconocedor no completó el dictado (código " + code + "). Puedes escribir el registro.";
                    };
                    finish(null, message);
                }
                @Override public void onReadyForSpeech(Bundle ignored) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rms) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onPartialResults(Bundle ignored) {}
                @Override public void onEvent(int type, Bundle ignored) {}
            });
            handler.postDelayed(timeout, 30_000);
            instance.startListening(intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true));
        } catch (RuntimeException error) {
            finish(null, "Android no pudo iniciar el dictado integrado.");
        }
    }

    void cancel() { handler.post(() -> finish(null, null)); }

    private void finish(String text, String error) {
        handler.removeCallbacks(timeout);
        PluginCall call = active;
        active = null;
        SpeechRecognizer instance = recognizer;
        recognizer = null;
        if (instance != null) instance.destroy();
        if (call == null) return;
        if (error != null) call.reject(error);
        else call.resolve(text == null ? new JSObject() : new JSObject().put("text", text.trim()));
    }
}
