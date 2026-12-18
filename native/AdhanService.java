package com.sallialanabi.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;

import androidx.core.app.NotificationCompat;

/**
 * يشغّل صوت الأذان كامل عند دخول وقت الصلاة، ولو التطبيق مقفول.
 * الملفات أصلية داخل التطبيق (res/raw/adhan_<voice>.mp3) فمفيش نت مطلوب.
 */
public class AdhanService extends Service {

    static final String CHANNEL = "salli_adhan_v1";
    static final int NOTIF_ID = 4210;
    static final String ACTION_STOP = "com.sallialanabi.app.ADHAN_STOP";
    static final String EXTRA_VOICE = "voice";
    static final String EXTRA_TITLE = "title";
    static final String EXTRA_TEXT = "text";

    private MediaPlayer player;
    private PowerManager.WakeLock lock;

    public static void start(Context ctx, String voice, String title, String text) {
        Intent i = new Intent(ctx, AdhanService.class)
                .putExtra(EXTRA_VOICE, voice == null ? "nafees" : voice)
                .putExtra(EXTRA_TITLE, title == null ? "حان وقت الصلاة" : title)
                .putExtra(EXTRA_TEXT, text == null ? "" : text);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) ctx.startForegroundService(i);
            else ctx.startService(i);
        } catch (Exception ignored) {
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopSelf();
            return START_NOT_STICKY;
        }
        String voice = intent == null ? "nafees" : intent.getStringExtra(EXTRA_VOICE);
        String title = intent == null ? "حان وقت الصلاة" : intent.getStringExtra(EXTRA_TITLE);
        String text = intent == null ? "" : intent.getStringExtra(EXTRA_TEXT);
        if (voice == null || voice.isEmpty()) voice = "nafees";
        if (title == null || title.isEmpty()) title = "حان وقت الصلاة";

        int res = getResources().getIdentifier("adhan_" + voice, "raw", getPackageName());
        if (res == 0) res = getResources().getIdentifier("adhan_nafees", "raw", getPackageName());

        startForeground(NOTIF_ID, buildNotification(title, text, false));

        if (res == 0) {
            // مفيش صوت مدمج: إشعار عادي بدل ما يفضل الخدمة شغالة من غير حاجة
            ReminderReceiver.show(this, title, text, NOTIF_ID, "vibrate");
            stopSelf();
            return START_NOT_STICKY;
        }

        try {
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                lock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "salli:adhan");
                lock.acquire(15 * 60 * 1000L);
            }
            if (player != null) {
                player.release();
                player = null;
            }
            player = MediaPlayer.create(this, res);
            if (player == null) {
                stopSelf();
                return START_NOT_STICKY;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                player.setAudioAttributes(new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build());
            }
            player.setOnCompletionListener(mp -> stopSelf());
            player.setOnErrorListener((mp, what, extra) -> {
                stopSelf();
                return true;
            });
            player.start();
        } catch (Exception e) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private Notification buildNotification(String title, String text, boolean playing) {
        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && nm != null) {
            NotificationChannel ch = new NotificationChannel(
                    CHANNEL, "الأذان", NotificationManager.IMPORTANCE_HIGH);
            ch.setSound(null, null); // الصوت بيتشغّل من الخدمة نفسها بجودة كاملة
            ch.enableVibration(false);
            nm.createNotificationChannel(ch);
        }
        Intent stop = new Intent(this, AdhanService.class).setAction(ACTION_STOP);
        PendingIntent stopPi = PendingIntent.getService(this, 11, stop,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent open = PendingIntent.getActivity(this, 12, launch,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_salli)
                .setContentTitle(title)
                .setContentText(text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(text))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setOngoing(true)
                .setAutoCancel(false)
                .setContentIntent(open)
                .addAction(0, "إيقاف الأذان", stopPi);
        return b.build();
    }

    @Override
    public void onDestroy() {
        try {
            if (player != null) {
                if (player.isPlaying()) player.stop();
                player.release();
                player = null;
            }
        } catch (Exception ignored) {
        }
        if (lock != null && lock.isHeld()) lock.release();
        super.onDestroy();
    }
}
