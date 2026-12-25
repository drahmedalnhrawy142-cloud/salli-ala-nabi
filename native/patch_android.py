"""
يضيف كود الزرار العايم (أندرويد أصلي) لمشروع أندرويد اللي بيتولّد وقت البناء.
بيتشغّل في GitHub Actions بعد `npx cap add android`.
"""
import pathlib
import shutil
import sys

PKG = "com.sallialanabi.app"
NATIVE = pathlib.Path("native")
MAIN = pathlib.Path("android/app/src/main")

java_dir = MAIN / "java" / PKG.replace(".", "/")
if not java_dir.exists():
    sys.exit(f"Missing folder: {java_dir} (is the package name still {PKG}?)")

# 1) ملفات الجافا
for name in ("FloatingService.java", "FloatingPlugin.java", "MainActivity.java",
             "ReminderReceiver.java", "BootReceiver.java", "AdhkarReceiver.java", "GardenReceiver.java", "EventReceiver.java", "UnlockAyahService.java", "UnlockAyahActivity.java", "PrayerAfterReceiver.java",
             "SalliWidgetProvider.java", "SalliFileProvider.java", "AdhanService.java"):
    shutil.copyfile(NATIVE / name, java_dir / name)
    print("copied", name)

# 2) صورة الزرار
drawable = MAIN / "res" / "drawable-nodpi"
drawable.mkdir(parents=True, exist_ok=True)
logo = NATIVE / "floating_logo.png"
if not logo.exists():
    logo = NATIVE / "floating_icon.png"
shutil.copyfile(logo, drawable / "floating_icon.png")
print("copied", logo.name, "as floating_icon.png")

# 3) AndroidManifest.xml
manifest_path = MAIN / "AndroidManifest.xml"
text = manifest_path.read_text(encoding="utf-8")

permissions = [
    "android.permission.SYSTEM_ALERT_WINDOW",
    "android.permission.FOREGROUND_SERVICE",
    "android.permission.FOREGROUND_SERVICE_SPECIAL_USE",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.VIBRATE",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.RECORD_AUDIO",
    "android.permission.WAKE_LOCK",
    "android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK",
    "android.permission.SCHEDULE_EXACT_ALARM",
]
lines = ""
for p in permissions:
    if p not in text:
        lines += f'    <uses-permission android:name="{p}" />\n'
if lines:
    if "<application" not in text:
        sys.exit("AndroidManifest.xml has no <application> tag")
    text = text.replace("<application", lines + "\n    <application", 1)

if "android.speech.RecognitionService" not in text:
    text = text.replace(
        "<application",
        '<queries>\n        <intent>\n            <action android:name="android.speech.RecognitionService" />\n        </intent>\n    </queries>\n\n    <application',
        1,
    )

if "FloatingService" not in text:
    service = (
        '        <service\n'
        '            android:name=".FloatingService"\n'
        '            android:exported="false"\n'
        '            android:foregroundServiceType="specialUse">\n'
        '            <property\n'
        '                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"\n'
        '                android:value="floating_prayer_button" />\n'
        '        </service>\n'
    )
    if "</application>" not in text:
        sys.exit("AndroidManifest.xml has no </application> tag")
    text = text.replace("</application>", service + "    </application>", 1)

if "UnlockAyahService" not in text:
    ua = (
        '        <service\n'
        '            android:name=".UnlockAyahService"\n'
        '            android:exported="false"\n'
        '            android:foregroundServiceType="specialUse">\n'
        '            <property\n'
        '                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"\n'
        '                android:value="unlock_ayah" />\n'
        '        </service>\n'
        '        <activity\n'
        '            android:name=".UnlockAyahActivity"\n'
        '            android:exported="false"\n'
        '            android:taskAffinity=""\n'
        '            android:excludeFromRecents="true"\n'
        '            android:theme="@android:style/Theme.Translucent.NoTitleBar" />\n'
    )
    text = text.replace("</application>", ua + "    </application>", 1)

# لوحة المفاتيح: تصغير الصفحة بدل رفعها كلها (adjustResize)
import re as _re
if "windowSoftInputMode" not in text:
    text = _re.sub(r'(<activity\b[^>]*android:name="[^"]*MainActivity")', r'\1\n            android:windowSoftInputMode="adjustResize"', text, count=1)
print("softInputMode:", "adjustResize" in text)

# صوت وأيقونة التذكيرات
raw = MAIN / "res" / "raw"
raw.mkdir(parents=True, exist_ok=True)
shutil.copyfile(NATIVE / "salli_full.mp3", raw / "salli_full.mp3")
shutil.copyfile(NATIVE / "salli_short.mp3", raw / "salli_short.mp3")
(MAIN / "res" / "drawable").mkdir(parents=True, exist_ok=True)
shutil.copyfile(NATIVE / "ic_stat_salli.xml", MAIN / "res" / "drawable" / "ic_stat_salli.xml")
print("copied reminder sound + icon")

# أصوات الأذان: public/adhan/<voice>.mp3 → res/raw/adhan_<voice>.mp3
adhan_src = pathlib.Path("public") / "adhan"
if adhan_src.is_dir():
    n = 0
    for f in sorted(adhan_src.glob("*.mp3")):
        shutil.copyfile(f, raw / ("adhan_" + f.name))
        n += 1
    print("copied", n, "adhan voices")

if "AdhanService" not in text:
    adhan_service = (
        '        <service\n'
        '            android:name=".AdhanService"\n'
        '            android:exported="false"\n'
        '            android:foregroundServiceType="mediaPlayback" />\n'
    )
    text = text.replace("</application>", adhan_service + "    </application>", 1)

if "ReminderReceiver" not in text:
    receivers = (
        '        <receiver android:name=".ReminderReceiver" android:exported="false" />\n'
        '        <receiver android:name=".BootReceiver" android:exported="true">\n'
        '            <intent-filter>\n'
        '                <action android:name="android.intent.action.BOOT_COMPLETED" />\n'
        '            </intent-filter>\n'
        '        </receiver>\n'
    )
    text = text.replace("</application>", receivers + "    </application>", 1)

# ويدجت الشاشة الرئيسية + تذكير الأذكار
(MAIN / "res" / "layout").mkdir(parents=True, exist_ok=True)
(MAIN / "res" / "xml").mkdir(parents=True, exist_ok=True)
shutil.copyfile(NATIVE / "salli_widget.xml", MAIN / "res" / "layout" / "salli_widget.xml")
shutil.copyfile(NATIVE / "widget_bg.xml", MAIN / "res" / "drawable" / "widget_bg.xml")
shutil.copyfile(NATIVE / "widget_btn.xml", MAIN / "res" / "drawable" / "widget_btn.xml")
shutil.copyfile(NATIVE / "salli_widget_info.xml", MAIN / "res" / "xml" / "salli_widget_info.xml")
shutil.copyfile(NATIVE / "salli_file_paths.xml", MAIN / "res" / "xml" / "salli_file_paths.xml")
print("copied widget resources")

if "SalliWidgetProvider" not in text:
    widget = (
        '        <receiver android:name=".SalliWidgetProvider" android:exported="true">\n'
        '            <intent-filter>\n'
        '                <action android:name="android.appwidget.action.APPWIDGET_UPDATE" />\n'
        '            </intent-filter>\n'
        '            <meta-data android:name="android.appwidget.provider"\n'
        '                android:resource="@xml/salli_widget_info" />\n'
        '        </receiver>\n'
        '        <receiver android:name=".AdhkarReceiver" android:exported="false" />\n'
        '        <receiver android:name=".GardenReceiver" android:exported="false" />\n'
        '        <receiver android:name=".EventReceiver" android:exported="false" />\n'
        '        <receiver android:name=".PrayerAfterReceiver" android:exported="false" />\n'
    )
    text = text.replace("</application>", widget + "    </application>", 1)

if "SalliFileProvider" not in text:
    provider = (
        '        <provider\n'
        '            android:name=".SalliFileProvider"\n'
        '            android:authorities="${applicationId}.salliprovider"\n'
        '            android:exported="false"\n'
        '            android:grantUriPermissions="true">\n'
        '            <meta-data\n'
        '                android:name="android.support.FILE_PROVIDER_PATHS"\n'
        '                android:resource="@xml/salli_file_paths" />\n'
        '        </provider>\n'
    )
    text = text.replace("</application>", provider + "    </application>", 1)

manifest_path.write_text(text, encoding="utf-8")
print("manifest patched")

# 4) شاشة البداية بتاعة أندرويد 12+: خلفية سودا + بدون أيقونة صغيرة
#    (اللوجو الكبير بيظهر من جوه التطبيق نفسه بعدها على طول)
import re

res = MAIN / "res"
(res / "drawable").mkdir(parents=True, exist_ok=True)
(res / "drawable" / "splash_empty.xml").write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n'
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"\n'
    '    android:width="24dp" android:height="24dp"\n'
    '    android:viewportWidth="24" android:viewportHeight="24">\n'
    '    <path android:fillColor="#00000000" android:pathData="M0,0h1v1h-1z" />\n'
    '</vector>\n',
    encoding="utf-8",
)
styles_path = res / "values" / "styles.xml"
st = styles_path.read_text(encoding="utf-8")
extra = (
    '        <item name="windowSplashScreenBackground">#000000</item>\n'
    '        <item name="windowSplashScreenAnimatedIcon">@drawable/splash_empty</item>\n'
    '        <item name="android:windowSplashScreenBackground">#000000</item>\n'
    '        <item name="android:windowSplashScreenIconBackgroundColor">#000000</item>\n'
)
pattern = re.compile(r'(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)(.*?)(</style>)', re.S)
m = pattern.search(st)
if m and "windowSplashScreenBackground" not in m.group(2):
    st = st[: m.end(1)] + "\n" + extra + st[m.end(1):]
    styles_path.write_text(st, encoding="utf-8")
    print("splash theme patched")
else:
    print("splash theme: not patched (style missing or already set)")


# 5) توقيع ثابت: مفتاح التوقيع الموجود في المستودع هو اللي يوقّع الـAPK، مش مفتاح بيتولّد كل بناء.
#    (جِرادل بيدوّر على ~/.android/debug.keystore وممكن ما يلاقيهوش في بيئة البناء، فبيولّد مفتاح جديد،
#    وساعتها التحديث فوق نسخة قديمة بيترفض.)
import os as _os
# في بناء GitHub بيزيد رقم النسخة تلقائيًا مع كل تحديث، علشان أندرويد يقبل التحديث فوق القديم
_run = _os.environ.get("SALLI_BUILD_NUMBER", "").strip()
VERSION_CODE = (1000 + int(_run)) if _run.isdigit() else 2
VERSION_NAME = ("1.1.%s" % _run) if _run.isdigit() else "1.1"

APP_DIR = MAIN.parent.parent                        # android/app  (MAIN = android/app/src/main)
if APP_DIR.name != "app":
    sys.exit("unexpected android layout: app dir is " + str(APP_DIR))
gradle_path = APP_DIR / "build.gradle"
if not gradle_path.exists():
    gradle_path = APP_DIR / "build.gradle.kts"
if not gradle_path.exists():
    sys.exit("app/build.gradle not found")

if gradle_path.suffix == ".kts":
    sys.exit("build.gradle.kts detected: التوقيع الثابت محتاج تعديل السكربت لصيغة kotlin")

g = gradle_path.read_text(encoding="utf-8")
shutil.copyfile(NATIVE / "debug.keystore", APP_DIR / "salli.keystore")

if "signingConfigs" not in g:
    marker = "android {"
    if marker not in g:
        sys.exit("android { block not found in build.gradle")
    block = (
        "android {\n"
        "    signingConfigs {\n"
        "        salli {\n"
        "            storeFile file('salli.keystore')\n"
        "            storePassword 'android'\n"
        "            keyAlias 'androiddebugkey'\n"
        "            keyPassword 'android'\n"
        "        }\n"
        "    }\n"
    )
    g = g.replace(marker, block, 1)

if "signingConfig signingConfigs.salli" not in g:
    if "buildTypes {" not in g:
        sys.exit("buildTypes block not found in build.gradle")
    g = g.replace("buildTypes {", "buildTypes {\n        debug {\n            signingConfig signingConfigs.salli\n        }", 1)

import re as _re
if not _re.search(r"versionCode\s+\d+", g) or not _re.search(r'versionName\s+"[^"]*"', g):
    sys.exit("versionCode/versionName not found in build.gradle")
g2 = _re.sub(r"versionCode\s+\d+", "versionCode %d" % VERSION_CODE, g, count=1)
g2 = _re.sub(r'versionName\s+"[^"]*"', 'versionName "%s"' % VERSION_NAME, g2, count=1)
gradle_path.write_text(g2, encoding="utf-8")
print("signing: fixed keystore wired from", APP_DIR / "salli.keystore", "versionCode =", VERSION_CODE)
