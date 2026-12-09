#!/usr/bin/env bash
# Customizes the Android project made by `npx cap add android` for Vitrina: icons, name, splash, version, signing.
set -euo pipefail

RUN="${GITHUB_RUN_NUMBER:-1}"
VERSION="${APP_VERSION:-1.0}"
APP=android/app
RES=$APP/src/main/res

# 1) Icons
find "$RES" -name 'splash.png' -delete
cp -R android-res/. "$RES/"

# 2) Name under the icon
STR=$RES/values/strings.xml
perl -0pi -e 's|<string name="app_name">[^<]*</string>|<string name="app_name">Vitrina</string>|; s|<string name="title_activity_main">[^<]*</string>|<string name="title_activity_main">Vitrina</string>|' "$STR"

# 3) Dark-blue splash with the icon (Android 12+)
STY=$RES/values/styles.xml
perl -0pi -e 's|(<style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">)|$1\n        <item name="windowSplashScreenBackground">#151A3D</item>\n        <item name="windowSplashScreenAnimatedIcon">\@mipmap/ic_launcher_foreground</item>|' "$STY"

# 4) Target SDK 34 (installed directly, not from Play)
sed -i -E 's/targetSdkVersion = [0-9]+/targetSdkVersion = 34/' android/variables.gradle

# 5) Version: name = product version, code = build number (every APK installs as an update)
sed -i -E "s/versionCode [0-9]+/versionCode ${RUN}/; s/versionName \"[^\"]*\"/versionName \"${VERSION}\"/" "$APP/build.gradle"

# 6) Release signing with the permanent key (password only in GitHub Secrets)
cat >> "$APP/build.gradle" <<'GRADLE'

android {
    signingConfigs {
        vitrina {
            storeFile file("release.jks")
            storePassword System.getenv("VITRINA_KEY_PASS")
            keyAlias "vitrina"
            keyPassword System.getenv("VITRINA_KEY_PASS")
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.vitrina
            minifyEnabled false
        }
    }
}
GRADLE

echo "--- versions"; grep -n -E 'versionCode|versionName' "$APP/build.gradle"
