#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
SDK_DIR="$HOME/Library/Android/sdk"
BUILD_TOOLS="$SDK_DIR/build-tools/36.0.0"
ANDROID_JAR="$SDK_DIR/platforms/android-34/android.jar"
JAVA_HOME="/opt/homebrew/opt/openjdk@25/libexec/openjdk.jdk/Contents/Home"
export PATH="$JAVA_HOME/bin:$BUILD_TOOLS:$PATH"

OUT_DIR="$ROOT_DIR/public/downloads"
mkdir -p "$OUT_DIR"

python3 "$ANDROID_DIR/gen_icons.py"

KEYSTORE="$ANDROID_DIR/zwinkit-debug.keystore"
if [ ! -f "$KEYSTORE" ]; then
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" \
    -storepass zwinkit123 \
    -alias zwinkit \
    -keypass zwinkit123 \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Zwinkit Sandip University, OU=EE Project, O=Sandip University, L=Nashik, ST=Maharashtra, C=IN"
fi

build_variant() {
  local VARIANT="$1"
  local PKG="$2"
  local APP_NAME="$3"
  local LIVE_URL="$4"
  local OFFLINE_URL="$5"
  local STATUS_COLOR="$6"
  local APK_NAME="$7"

  local WORK="$ANDROID_DIR/build/$VARIANT"
  rm -rf "$WORK"
  mkdir -p "$WORK/res/values" "$WORK/res/mipmap-xxxhdpi" "$WORK/java" "$WORK/classes" "$WORK/dex" "$WORK/assets/www"

  cp "$ANDROID_DIR/variants/$VARIANT/res/mipmap-xxxhdpi/ic_launcher.png" "$WORK/res/mipmap-xxxhdpi/ic_launcher.png"

  cat > "$WORK/res/values/strings.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<resources>
  <string name="app_name">$APP_NAME</string>
</resources>
EOF

  cat > "$WORK/AndroidManifest.xml" <<EOF
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="$PKG"
    android:versionCode="1"
    android:versionName="1.0.0">

    <uses-sdk android:minSdkVersion="24" android:targetSdkVersion="34" />
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:label="@string/app_name"
        android:icon="@mipmap/ic_launcher"
        android:usesCleartextTraffic="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

  local PKG_PATH="${PKG//./\/}"
  mkdir -p "$WORK/java/$PKG_PATH"
  sed \
    -e "s|__PACKAGE_NAME__|$PKG|g" \
    -e "s|__LIVE_URL__|$LIVE_URL|g" \
    -e "s|__OFFLINE_URL__|$OFFLINE_URL|g" \
    -e "s|__STATUS_COLOR__|$STATUS_COLOR|g" \
    "$ANDROID_DIR/MainActivity.java.tpl" > "$WORK/java/$PKG_PATH/MainActivity.java"

  # Bundle web assets for instant offline fallback inside the APK
  cp "$ROOT_DIR/public/index.html" "$ROOT_DIR/public/app.html" "$ROOT_DIR/public/shopkeeper.html" "$ROOT_DIR/public/manifest.webmanifest" "$WORK/assets/www/"
  cp -R "$ROOT_DIR/public/css" "$ROOT_DIR/public/js" "$ROOT_DIR/public/assets" "$WORK/assets/www/"

  aapt2 compile --dir "$WORK/res" -o "$WORK/res.zip"
  aapt2 link \
    -I "$ANDROID_JAR" \
    --manifest "$WORK/AndroidManifest.xml" \
    -A "$WORK/assets" \
    --auto-add-overlay \
    --java "$WORK/java" \
    -o "$WORK/unaligned.apk" \
    "$WORK/res.zip"

  javac --release 11 -classpath "$ANDROID_JAR" -d "$WORK/classes" "$WORK/java/$PKG_PATH/MainActivity.java"
  jar cf "$WORK/app.jar" -C "$WORK/classes" .
  d8 --min-api 24 --lib "$ANDROID_JAR" --output "$WORK/dex" "$WORK/app.jar"

  (cd "$WORK/dex" && zip -q "$WORK/unaligned.apk" classes.dex)

  zipalign -p -f 4 "$WORK/unaligned.apk" "$WORK/aligned.apk"
  apksigner sign \
    --ks "$KEYSTORE" \
    --ks-key-alias zwinkit \
    --ks-pass pass:zwinkit123 \
    --key-pass pass:zwinkit123 \
    --out "$OUT_DIR/$APK_NAME" \
    "$WORK/aligned.apk"

  apksigner verify --print-certs "$OUT_DIR/$APK_NAME"
  ls -lh "$OUT_DIR/$APK_NAME"
}

build_variant \
  "student" \
  "com.sandip.zwinkit.student" \
  "Zwinkit Student" \
  "https://zwinkit-sandip.netlify.app/app.html" \
  "file:///android_asset/www/app.html" \
  "#FF6B00" \
  "zwinkit-student.apk"

build_variant \
  "shopkeeper" \
  "com.sandip.zwinkit.shopkeeper" \
  "Zwinkit Partner" \
  "https://zwinkit-sandip.netlify.app/shopkeeper.html" \
  "file:///android_asset/www/shopkeeper.html" \
  "#0F172A" \
  "zwinkit-shopkeeper.apk"

echo "APKS_BUILT_OK"
