package com.noor.alquran;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONObject;
import java.util.Calendar;
import java.util.Iterator;

public class AdhanAlarmReceiver extends BroadcastReceiver {
    public static final String PREFS = "noor_adhan_native";
    private static final int REQUEST_CODE = 4812;

    @Override
    public void onReceive(Context context, Intent intent) {
        String prayer = intent.getStringExtra("prayer");
        String asset = intent.getStringExtra("asset");
        if (prayer != null && asset != null) {
            Intent service = new Intent(context, AdhanPlaybackService.class);
            service.putExtra("prayer", prayer);
            service.putExtra("asset", asset);
            if (Build.VERSION.SDK_INT >= 26) context.startForegroundService(service);
            else context.startService(service);
        }
        scheduleNext(context);
    }

    public static void cancel(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        Intent alarm = new Intent(context, AdhanAlarmReceiver.class);
        PendingIntent pi = PendingIntent.getBroadcast(context, REQUEST_CODE, alarm,
            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        if (pi != null) {
            manager.cancel(pi);
            pi.cancel();
        }
    }

    public static void scheduleNext(Context context) {
        android.content.SharedPreferences prefs = context.getSharedPreferences(PREFS, 0);
        if (!prefs.getBoolean("enabled", false)) return;
        String raw = prefs.getString("prayers", "{}");
        String fajrAsset = prefs.getString("fajrAsset", "azan_fajr.mp3");
        String otherAsset = prefs.getString("otherAsset", "azan_nasr_eldin_tobar_trimmed.mp3");
        try {
            JSONObject times = new JSONObject(raw);
            String[] keys = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
            Calendar now = Calendar.getInstance();
            Calendar best = null;
            String bestKey = null;
            for (String key : keys) {
                String value = times.optString(key, "");
                if (value.isEmpty()) continue;
                String[] parts = value.split(":");
                if (parts.length < 2) continue;
                Calendar candidate = Calendar.getInstance();
                candidate.set(Calendar.HOUR_OF_DAY, Integer.parseInt(parts[0]));
                candidate.set(Calendar.MINUTE, Integer.parseInt(parts[1]));
                candidate.set(Calendar.SECOND, 5);
                candidate.set(Calendar.MILLISECOND, 0);
                if (!candidate.after(now)) candidate.add(Calendar.DAY_OF_YEAR, 1);
                if (best == null || candidate.before(best)) {
                    best = candidate;
                    bestKey = key;
                }
            }
            if (best == null || bestKey == null) return;
            String asset = "Fajr".equals(bestKey) ? fajrAsset : otherAsset;
            Intent alarm = new Intent(context, AdhanAlarmReceiver.class);
            alarm.putExtra("prayer", bestKey);
            alarm.putExtra("asset", asset);
            PendingIntent pi = PendingIntent.getBroadcast(context, REQUEST_CODE, alarm,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (Build.VERSION.SDK_INT >= 31 && manager.canScheduleExactAlarms()) {
                manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best.getTimeInMillis(), pi);
            } else if (Build.VERSION.SDK_INT >= 23) {
                manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, best.getTimeInMillis(), pi);
            } else {
                manager.setExact(AlarmManager.RTC_WAKEUP, best.getTimeInMillis(), pi);
            }
        } catch (Exception ignored) {
        }
    }
}