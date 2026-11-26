package com.garagetitan.ionic.workspace;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;
import android.text.TextUtils;
import com.garagetitan.ionic.MainActivity;
import com.garagetitan.ionic.R;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class ReminderJob extends JobService {
    private static final int ID = 8172;
    private static final String CHANNEL = "garage_maintenance";
    private static final String PREF = "garage_reminders";

    @Override public boolean onStartJob(JobParameters ignored) {
        deliver(this);
        return false;
    }

    @Override public boolean onStopJob(JobParameters ignored) { return true; }

    static boolean configure(Context context, boolean enabled, String json) {
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (scheduler == null || manager == null) return false;
        if (!enabled) {
            context.getSharedPreferences(PREF, MODE_PRIVATE).edit().clear().apply();
            scheduler.cancel(ID);
            manager.cancel(ID);
            return true;
        }
        if (scheduler.getPendingJob(ID) == null) {
            JobInfo job = new JobInfo.Builder(ID, new ComponentName(context, ReminderJob.class))
                .setPersisted(true).setPeriodic(12 * 60 * 60 * 1000L).build();
            if (scheduler.schedule(job) != JobScheduler.RESULT_SUCCESS) return false;
        }
        context.getSharedPreferences(PREF, MODE_PRIVATE).edit().putBoolean("enabled", true).putString("queue", json).apply();
        deliver(context);
        return true;
    }

    static boolean canNotify(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null || !manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    private static void deliver(Context context) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return;
        if (!canNotify(context)) return;
        var state = context.getSharedPreferences(PREF, MODE_PRIVATE);
        if (!state.getBoolean("enabled", false)) return;
        var items = new ArrayList<String>();
        Calendar boundary = Calendar.getInstance();
        boundary.add(Calendar.DATE, 30);
        String cutoff = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(boundary.getTime());
        try {
            JSONArray entries = new JSONArray(state.getString("queue", "[]"));
            for (int index = 0; index < entries.length(); index++) {
                JSONObject row = entries.getJSONObject(index);
                String date = row.optString("date");
                if (row.optBoolean("soonByKm") || (!date.isEmpty() && date.compareTo(cutoff) <= 0)) items.add(row.getString("label"));
            }
        } catch (JSONException ignored) { return; }
        if (items.isEmpty()) { manager.cancel(ID); return; }
        if (Build.VERSION.SDK_INT >= 26)
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Mantenimiento y documentos", NotificationManager.IMPORTANCE_DEFAULT));
        Notification.Builder builder = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        Intent activity = new Intent(context, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent target = PendingIntent.getActivity(context, ID, activity, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String title = items.size() + (items.size() == 1 ? " aviso vehicular" : " avisos vehiculares");
        manager.notify(ID, builder.setContentTitle(title).setContentText(items.get(0))
            .setStyle(new Notification.BigTextStyle().bigText(TextUtils.join("\n", items.subList(0, Math.min(5, items.size())))))
            .setSmallIcon(R.drawable.garage_mark).setContentIntent(target).setOnlyAlertOnce(true).setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).build());
    }
}
