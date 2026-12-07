package com.noor.alquran;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.content.res.AssetFileDescriptor;
import android.os.Build;
import android.os.IBinder;
import android.os.Handler;
import android.os.Looper;
import androidx.core.app.NotificationCompat;
import java.io.IOException;

public class AdhanPlaybackService extends Service {
    private static final String CHANNEL = "noor_adhan_playback";
    private MediaPlayer player;

    @Override
    public void onCreate() {
        super.onCreate();
        createChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String prayer = intent == null ? "الصلاة" : intent.getStringExtra("prayer");
        String asset = intent == null ? null : intent.getStringExtra("asset");
        Notification notification = buildNotification(prayer == null ? "الصلاة" : prayer);
        if (Build.VERSION.SDK_INT >= 29) {
            startForeground(4820, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        } else {
            startForeground(4820, notification);
        }
        playAsset(asset, startId);
        return START_NOT_STICKY;
    }

    private void playAsset(String name, int startId) {
        releasePlayer();
        if (name == null) { stopSelf(startId); return; }
        try {
            AssetFileDescriptor afd = getAssets().openFd("public/" + name);
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                .build());
            player.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
            afd.close();
            player.setOnCompletionListener(mp -> stopSelf(startId));
            player.setOnErrorListener((mp, what, extra) -> { stopSelf(startId); return true; });
            player.setOnPreparedListener(mp -> {
                mp.start();
                if ("azan_nasr_eldin_tobar_trimmed.mp3".equals(name)) {
                    new Handler(Looper.getMainLooper()).postDelayed(() -> {
                        if (player == mp) stopSelf(startId);
                    }, 264000L);
                }
            });
            player.prepare();
        } catch (Exception e) {
            stopSelf(startId);
        }
    }

    private Notification buildNotification(String prayer) {
        Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent content = launch == null ? null : PendingIntent.getActivity(this, 4821, launch,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, CHANNEL)
            .setSmallIcon(getApplicationInfo().icon)
            .setContentTitle("نور القرآن")
            .setContentText("حان الآن موعد صلاة " + prayer)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setOngoing(true);
        if (content != null) builder.setContentIntent(content);
        return builder.build();
    }

    private void createChannel() {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel channel = new NotificationChannel(CHANNEL, "تشغيل الأذان",
                NotificationManager.IMPORTANCE_LOW);
            channel.setDescription("إشعار تشغيل الأذان في موعد الصلاة");
            getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
    }

    private void releasePlayer() {
        if (player != null) {
            try { if (player.isPlaying()) player.stop(); } catch (Exception ignored) {}
            player.release();
            player = null;
        }
    }

    @Override
    public void onDestroy() {
        releasePlayer();
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) { return null; }
}