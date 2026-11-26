package com.garagetitan.ionic.workspace;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.util.Base64;
import android.view.HapticFeedbackConstants;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.RandomAccessFile;
import java.util.ArrayList;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "GaragePlatform", permissions = {
    @Permission(strings = Manifest.permission.POST_NOTIFICATIONS, alias = "notificaciones"),
    @Permission(strings = Manifest.permission.RECORD_AUDIO, alias = "microfono")
})
public final class GaragePlatformPlugin extends Plugin implements SensorEventListener {
    private static final int PART = 192 * 1024;
    private static final int LIMIT = 58 * 1024 * 1024;
    private final ExecutorService files = Executors.newSingleThreadExecutor();
    private final DeviceSpeech microphone = new DeviceSpeech();
    private SensorManager sensors;
    private Sensor accelerometer;
    private volatile boolean motionActive;
    private String cameraToken;

    @Override public void load() {
        sensors = getContext().getSystemService(SensorManager.class);
        accelerometer = sensors == null ? null : sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
        files.execute(() -> {
            File[] old = folder().listFiles();
            if (old == null) return;
            for (File entry : old) {
                if (System.currentTimeMillis() - entry.lastModified() <= 86_400_000L) continue;
                File[] children = entry.listFiles();
                if (children != null) for (File child : children) child.delete();
                entry.delete();
            }
        });
    }

    @Override protected void handleOnPause() { stopSensor(); microphone.cancel(); }
    @Override protected void handleOnDestroy() { stopSensor(); microphone.cancel(); files.shutdown(); }

    private File folder() { return new File(getContext().getCacheDir(), "workspace-transfer"); }

    private File path(String token) throws IOException {
        if (token == null || !token.matches("[0-9a-f-]{36}")) throw new IOException("Identificador de archivo inválido.");
        return new File(folder(), token);
    }

    private File create(String token) throws IOException {
        File target = path(token);
        if ((!folder().isDirectory() && !folder().mkdirs()) || !target.createNewFile())
            throw new IOException("No se pudo preparar el archivo temporal.");
        return target;
    }

    private File transfer(PluginCall call) throws IOException {
        File source = path(call.getString("token"));
        if (!source.isFile()) throw new IOException("El archivo temporal ya no está disponible.");
        return source;
    }

    @PluginMethod public void createTransfer(PluginCall call) {
        files.execute(() -> {
            try {
                String token = UUID.randomUUID().toString();
                create(token);
                call.resolve(new JSObject().put("token", token));
            } catch (IOException e) { call.reject(e.getMessage()); }
        });
    }

    @PluginMethod public void deleteTransfer(PluginCall call) {
        files.execute(() -> {
            try { path(call.getString("token")).delete(); call.resolve(); }
            catch (IOException e) { call.reject(e.getMessage()); }
        });
    }

    @PluginMethod public void writePart(PluginCall call) {
        files.execute(() -> {
            try {
                File target = transfer(call);
                String content = call.getString("content", "");
                if (content.isEmpty() || content.length() > PART * 4 / 3 + 4) throw new IOException("Bloque inválido.");
                byte[] bytes = Base64.decode(content, Base64.DEFAULT);
                if (bytes.length > PART || target.length() + bytes.length > LIMIT) throw new IOException("El archivo supera el límite.");
                try (OutputStream stream = new FileOutputStream(target, true)) { stream.write(bytes); }
                call.resolve();
            } catch (IOException | IllegalArgumentException e) { call.reject(e.getMessage()); }
        });
    }

    @PluginMethod public void readPart(PluginCall call) {
        files.execute(() -> {
            int offset = call.getInt("offset", -1);
            try (RandomAccessFile source = new RandomAccessFile(transfer(call), "r")) {
                if (offset < 0 || offset >= source.length()) throw new IOException("Posición de lectura inválida.");
                source.seek(offset);
                byte[] bytes = new byte[(int) Math.min(PART, source.length() - offset)];
                source.readFully(bytes);
                call.resolve(new JSObject().put("content", Base64.encodeToString(bytes, Base64.NO_WRAP)));
            } catch (IOException e) { call.reject(e.getMessage()); }
        });
    }

    private void launch(PluginCall call, Intent intent, String result) {
        try { startActivityForResult(call, intent, result); }
        catch (ActivityNotFoundException | SecurityException e) { call.reject("No hay una aplicación disponible para esta acción."); }
    }

    private String displayName(PluginCall call) {
        String name = call.getString("name", "GarageTitan");
        String safe = name.replaceAll("[/\\\\\\p{Cntrl}]", "_").trim();
        return safe.isEmpty() || safe.equals(".") || safe.equals("..") ? "GarageTitan" : safe.substring(0, Math.min(120, safe.length()));
    }

    @PluginMethod public void saveFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime", "application/octet-stream")).putExtra(Intent.EXTRA_TITLE, displayName(call));
        launch(call, intent, "saved");
    }

    @ActivityCallback private void saved(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri == null) { call.resolve(new JSObject().put("saved", false)); return; }
        files.execute(() -> {
            try (InputStream in = new FileInputStream(transfer(call)); OutputStream out = getContext().getContentResolver().openOutputStream(uri, "wt")) {
                copy(in, out, LIMIT);
                call.resolve(new JSObject().put("saved", true));
            } catch (IOException | SecurityException e) { call.reject("No se pudo guardar en la ubicación seleccionada."); }
        });
    }

    @PluginMethod public void openFile(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("mime", "*/*"));
        JSArray types = call.getArray("mimeTypes");
        if (types != null && types.length() > 0 && types.length() <= 10) {
            String[] values = new String[types.length()];
            for (int i = 0; i < values.length; i++) values[i] = types.optString(i);
            intent.putExtra(Intent.EXTRA_MIME_TYPES, values);
        }
        launch(call, intent, "opened");
    }

    @ActivityCallback private void opened(PluginCall call, ActivityResult result) {
        if (call == null) return;
        Uri uri = result.getResultCode() == Activity.RESULT_OK && result.getData() != null ? result.getData().getData() : null;
        if (uri == null) { call.resolve(new JSObject().put("cancelled", true)); return; }
        files.execute(() -> {
            String token = UUID.randomUUID().toString();
            File target = null;
            try {
                target = create(token);
                try (InputStream in = getContext().getContentResolver().openInputStream(uri); OutputStream out = new FileOutputStream(target)) {
                    copy(in, out, Math.min(LIMIT, call.getInt("limit", LIMIT)));
                }
                String mime = getContext().getContentResolver().getType(uri);
                call.resolve(handle(token, target, mime == null ? "application/octet-stream" : mime));
            } catch (IOException | SecurityException e) {
                if (target != null) target.delete();
                call.reject(e.getMessage() != null ? e.getMessage() : "No se pudo leer el archivo.");
            }
        });
    }

    @PluginMethod public void takePhoto(PluginCall call) {
        if (cameraToken != null) { call.reject("La cámara ya está abierta."); return; }
        try {
            String token = UUID.randomUUID().toString();
            Intent intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
            if (intent.resolveActivity(getContext().getPackageManager()) == null) {
                call.reject("Este dispositivo no tiene una aplicación de cámara disponible.");
                return;
            }
            File file = create(token);
            Uri output = uri(file);
            intent.putExtra(MediaStore.EXTRA_OUTPUT, output);
            intent.setClipData(ClipData.newRawUri("Fotografía", output));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
            cameraToken = token;
            try { startActivityForResult(call, intent, "photo"); }
            catch (ActivityNotFoundException | SecurityException e) {
                cameraToken = null; file.delete(); call.reject("No se pudo abrir la cámara.");
            }
        } catch (IOException e) { call.reject(e.getMessage()); }
    }

    @ActivityCallback private void photo(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String token = cameraToken;
        cameraToken = null;
        try {
            File file = path(token);
            if (result.getResultCode() != Activity.RESULT_OK) {
                file.delete(); call.resolve(new JSObject().put("cancelled", true));
            } else if (file.length() == 0 || file.length() > 20 * 1024 * 1024) {
                file.delete(); call.reject("La cámara devolvió una imagen vacía o demasiado grande.");
            } else call.resolve(handle(token, file, "image/jpeg"));
        } catch (IOException e) { call.reject("La captura ya no está disponible. Inténtalo de nuevo."); }
    }

    @PluginMethod public void shareFile(PluginCall call) { openExternal(call, false); }

    @PluginMethod public void viewFile(PluginCall call) { openExternal(call, true); }

    private void openExternal(PluginCall call, boolean view) {
        File named = null;
        try {
            File source = transfer(call);
            File directory = new File(folder(), source.getName() + "-share");
            if (!directory.mkdir()) throw new IOException("No se pudo preparar el archivo compartido.");
            named = new File(directory, displayName(call));
            if (!source.renameTo(named)) throw new IOException("No se pudo preparar el archivo compartido.");
            String mime = call.getString("mime", "*/*");
            Uri uri = uri(named);
            Intent intent = view ? new Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime)
                : new Intent(Intent.ACTION_SEND).setType(mime).putExtra(Intent.EXTRA_STREAM, uri);
            intent.setClipData(ClipData.newRawUri(named.getName(), uri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            if (view) getActivity().startActivity(intent);
            else getActivity().startActivity(Intent.createChooser(intent, "Compartir archivo"));
            call.resolve();
        } catch (IOException | ActivityNotFoundException | SecurityException e) {
            if (named != null) { named.delete(); named.getParentFile().delete(); }
            call.reject(view ? "No hay una aplicación instalada que pueda abrir este archivo." : "No se pudo compartir el archivo.");
        }
    }

    @PluginMethod public void notificationSettings(PluginCall call) {
        Intent intent = Build.VERSION.SDK_INT >= 26
            ? new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName())
            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
        try { getActivity().startActivity(intent); call.resolve(); }
        catch (ActivityNotFoundException e) { call.reject("Abre los ajustes de notificaciones de Android."); }
    }

    private Uri uri(File file) {
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
    }

    private static JSObject handle(String token, File file, String mime) {
        return new JSObject().put("token", token).put("size", file.length()).put("mime", mime);
    }

    private static void copy(InputStream in, OutputStream out, int limit) throws IOException {
        if (in == null || out == null) throw new IOException("No se pudo abrir el archivo.");
        byte[] buffer = new byte[32 * 1024];
        int written = 0;
        for (int count; (count = in.read(buffer)) != -1;) {
            written += count;
            if (written > limit) throw new IOException("El archivo supera el límite admitido.");
            out.write(buffer, 0, count);
        }
    }

    private Intent speechIntent(PluginCall call) {
        return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("locale", "es-DO"))
            .putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, call.getBoolean("offline", false))
            .putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Describe el mantenimiento");
    }

    @PluginMethod public void recognize(PluginCall call) {
        if (call.getBoolean("offline", false)) {
            if (getPermissionState("microfono") == PermissionState.GRANTED) microphonePermission(call);
            else requestPermissionForAlias("microfono", call, "microphonePermission");
            return;
        }
        Intent intent = speechIntent(call);
        if (intent.resolveActivity(getContext().getPackageManager()) == null) {
            call.reject("No hay un servicio de dictado disponible. Puedes escribir el registro.");
            return;
        }
        launch(call, intent, "recognized");
    }

    @PermissionCallback private void microphonePermission(PluginCall call) {
        if (getPermissionState("microfono") != PermissionState.GRANTED) {
            call.reject("El permiso de micrófono se denegó. Puedes escribir el registro.");
            return;
        }
        getActivity().runOnUiThread(() -> microphone.start(getContext(), call, speechIntent(call)));
    }

    @PluginMethod public void cancelDictation(PluginCall call) { microphone.cancel(); call.resolve(); }

    @ActivityCallback private void recognized(PluginCall call, ActivityResult result) {
        if (call == null) return;
        ArrayList<String> words = result.getResultCode() == Activity.RESULT_OK && result.getData() != null
            ? result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS) : null;
        if (words == null || words.isEmpty()) call.resolve();
        else call.resolve(new JSObject().put("text", words.get(0)));
    }

    @PluginMethod public void sensors(PluginCall call) { call.resolve(new JSObject().put("accelerometer", accelerometer != null)); }

    @PluginMethod public void startMotion(PluginCall call) {
        if (accelerometer == null) { call.reject("Este dispositivo no tiene acelerómetro."); return; }
        getActivity().runOnUiThread(() -> {
            if (!motionActive) motionActive = sensors.registerListener(this, accelerometer, 50_000);
            if (motionActive) call.resolve();
            else call.reject("No se pudo iniciar el acelerómetro.");
        });
    }

    @PluginMethod public void stopMotion(PluginCall call) { stopSensor(); call.resolve(); }

    private void stopSensor() {
        motionActive = false;
        if (sensors != null) sensors.unregisterListener(this);
    }

    @Override public void onSensorChanged(SensorEvent event) {
        if (!motionActive || event.values.length < 3) return;
        notifyListeners("acceleration", new JSObject().put("x", (double) event.values[0])
            .put("y", (double) event.values[1]).put("z", (double) event.values[2]));
    }

    @Override public void onAccuracyChanged(Sensor sensor, int accuracy) {}

    @PluginMethod public void haptic(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().getDecorView().performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK);
            call.resolve();
        });
    }

    @PluginMethod public void enableReminders(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && getPermissionState("notificaciones") != PermissionState.GRANTED)
            requestPermissionForAlias("notificaciones", call, "notificationPermission");
        else notificationPermission(call);
    }

    @PermissionCallback private void notificationPermission(PluginCall call) {
        call.resolve(new JSObject().put("granted", Build.VERSION.SDK_INT < 33 ||
            getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED));
    }

    @PluginMethod public void setReminders(PluginCall call) {
        JSArray alerts = call.getArray("alerts");
        if (alerts == null) alerts = new JSArray();
        if (alerts.length() > 5000) { call.reject("Hay demasiados avisos para programar."); return; }
        if (!ReminderJob.configure(getContext(), call.getBoolean("enabled", false), alerts.toString())) {
            call.reject("Android no permitió programar los avisos.");
            return;
        }
        call.resolve(new JSObject().put("visible", ReminderJob.canNotify(getContext())));
    }
}
