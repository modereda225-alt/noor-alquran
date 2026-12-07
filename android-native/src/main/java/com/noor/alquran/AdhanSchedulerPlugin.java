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
        JSObject prayers = call.getObject("prayers", new JSObject());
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