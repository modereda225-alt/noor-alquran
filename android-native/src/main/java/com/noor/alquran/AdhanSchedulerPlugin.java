package com.noor.alquran;

import android.Manifest;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.app.ActivityCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONObject;

@CapacitorPlugin(name = "AdhanScheduler")
public class AdhanSchedulerPlugin extends Plugin {
    @PluginMethod
    public void scheduleDaily(PluginCall call) {
        boolean enabled = call.getBoolean("enabled", false);
        JSObject prayers = call.getObject("prayers");
        if (prayers == null) prayers = new JSObject();
        String fajr = call.getString("fajrAsset", "azan_fajr.mp3");
        String other = call.getString("otherAsset", "azan_nasr_eldin_tobar_trimmed.mp3");
        getContext().getSharedPreferences(AdhanAlarmReceiver.PREFS, 0)
            .edit()
            .putBoolean("enabled", enabled)
            .putString("prayers", prayers.toString())
            .putString("fajrAsset", fajr)
            .putString("otherAsset", other)
            .apply();
        if (enabled) {
            AdhanAlarmReceiver.scheduleNext(getContext());
        } else {
            AdhanAlarmReceiver.cancel(getContext());
            getContext().stopService(new android.content.Intent(getContext(), AdhanPlaybackService.class));
        }
        JSObject result = new JSObject();
        result.put("scheduled", enabled);
        call.resolve(result);
    }

    @PluginMethod
    public void requestExactAlarmPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 31) {
            android.app.AlarmManager manager = (android.app.AlarmManager) getContext().getSystemService(android.content.Context.ALARM_SERVICE);
            if (!manager.canScheduleExactAlarms()) {
                android.content.Intent intent = new android.content.Intent(android.provider.Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                intent.setData(android.net.Uri.parse("package:" + getContext().getPackageName()));
                getActivity().startActivity(intent);
            }
        }
        call.resolve();
    }

    @PluginMethod
    public void requestNotificationPermission(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 ||
            getContext().checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
            call.resolve();
            return;
        }
        ActivityCompat.requestPermissions(getActivity(),
            new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7319);
        call.resolve();
    }
}