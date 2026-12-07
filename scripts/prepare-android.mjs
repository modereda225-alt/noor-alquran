import { cp, readFile, writeFile, mkdir, rm } from "node:fs/promises";

const pkg = "android/app/src/main/java/com/noor/alquran";
await mkdir(pkg, { recursive: true });
await cp("android-native/src/main/java/com/noor/alquran/AdhanSchedulerPlugin.java", pkg + "/AdhanSchedulerPlugin.java");
await cp("android-native/src/main/java/com/noor/alquran/AdhanAlarmReceiver.java", pkg + "/AdhanAlarmReceiver.java");
await cp("android-native/src/main/java/com/noor/alquran/AdhanPlaybackService.java", pkg + "/AdhanPlaybackService.java");
await cp("android-native/src/main/java/com/noor/alquran/AdhanBootReceiver.java", pkg + "/AdhanBootReceiver.java");

const activity = pkg + "/MainActivity.java";
let java = await readFile(activity, "utf8");
if (!java.includes("AdhanSchedulerPlugin.class")) {
  java = java.replace(/import com\.getcapacitor\.BridgeActivity;/, "import com.getcapacitor.BridgeActivity;\nimport com.noor.alquran.AdhanSchedulerPlugin;");
  java = java.replace(/public class MainActivity extends BridgeActivity \{/,
    "public class MainActivity extends BridgeActivity {\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(AdhanSchedulerPlugin.class);\n        super.onCreate(savedInstanceState);\n    }");
  await writeFile(activity, java);
}

const manifestPath = "android/app/src/main/AndroidManifest.xml";
let xml = await readFile(manifestPath, "utf8");
const permissions = [
  '<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />',
  '<uses-permission android:name="android.permission.WAKE_LOCK" />',
  '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />',
  '<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE" />',
  '<uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />'
];
for (const p of permissions) if (!xml.includes(p)) xml = xml.replace("<manifest", "<manifest");
if (!xml.includes("android.permission.RECEIVE_BOOT_COMPLETED")) {
  xml = xml.replace(/<application/, permissions.join("\n    ") + "\n    <application");
}
const components = `
        <service
            android:name="com.noor.alquran.AdhanPlaybackService"
            android:exported="false"
            android:foregroundServiceType="mediaPlayback" />
        <receiver android:name="com.noor.alquran.AdhanAlarmReceiver" android:exported="false" />
        <receiver android:name="com.noor.alquran.AdhanBootReceiver" android:enabled="true" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>`;
if (!xml.includes("AdhanPlaybackService")) xml = xml.replace("</application>", components + "\n    </application>");

const admobApplicationId = '<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="ca-app-pub-9613864768280934~3488400318" />';
if (!xml.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  xml = xml.replace('</application>', '        ' + admobApplicationId + '\\n    </application>');
}

await writeFile(manifestPath, xml);

/* Generate the Quran-themed launcher icon for Android densities. */
const sharp = (await import("sharp")).default;
const iconSvg = await readFile("assets/icon.svg");
const iconTargets = [
  ["mipmap-mdpi",48],["mipmap-hdpi",72],["mipmap-xhdpi",96],
  ["mipmap-xxhdpi",144],["mipmap-xxxhdpi",192]
];
for (const [folder,size] of iconTargets) {
  const dir = "android/app/src/main/res/" + folder;
  await mkdir(dir, { recursive: true });
  const png = await sharp(iconSvg).resize(size,size).png().toBuffer();
  await writeFile(dir + "/ic_launcher.png", png);
  await writeFile(dir + "/ic_launcher_round.png", png);
}
console.log("Native Android Quran launcher icons and adhan service installed.");

/* Remove default adaptive launcher XMLs so Android uses the generated branded PNGs. */
for (const folder of ["mipmap-anydpi-v26"]) {
  const dir = "android/app/src/main/res/" + folder;
  for (const name of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
    try { await rm(dir + "/" + name); } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
}
